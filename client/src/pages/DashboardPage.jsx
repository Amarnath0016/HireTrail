// Protected dashboard page that coordinates fetching, filtering, creating, editing, and deleting applications.

import { Briefcase, Download, Kanban, LayoutList, Plus, SearchX } from 'lucide-react';
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios.js';
import ApplicationCard from '../components/ApplicationCard.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import FilterBar from '../components/FilterBar.jsx';
import Pagination from '../components/Pagination.jsx';
import { ApplicationSkeletonGrid, BoardSkeleton } from '../components/SkeletonCards.jsx';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import exportApplicationsToCsv from '../utils/exportCsv.js';

// Split drag-and-drop (@hello-pangea/dnd) so List view users do not download the board bundle.
const BoardView = lazy(() => import('../components/BoardView.jsx'));

// Split Recharts-based stats so the chart library loads independently from the application list.
const StatsSection = lazy(() => import('../components/StatsSection.jsx'));

const PAGE_SIZE = 6;
const BOARD_PAGE_SIZE = 100;
const VIEW_MODE_STORAGE_KEY = 'hiretrail_view_mode';

// Reads the saved list or board view preference from localStorage, defaulting to list view.
function getInitialViewMode() {
  try {
    const savedMode = localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    return savedMode === 'board' ? 'board' : 'list';
  } catch {
    return 'list';
  }
}

// Extracts the user's first name for a concise greeting above the dashboard heading.
function getFirstName(user) {
  const fullName = (user?.name || '').trim();
  if (fullName) {
    return fullName.split(/\s+/)[0];
  }

  const emailPrefix = (user?.email || '').split('@')[0];
  return emailPrefix || '';
}

// Component responsibility: manages dashboard state and connects List/Board views, ApplicationForm, FilterBar, and Pagination.
function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState(getInitialViewMode);
  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingApplication, setEditingApplication] = useState(null);
  const [statsRefreshKey, setStatsRefreshKey] = useState(0);
  const activeFetchControllerRef = useRef(null);

  // Delays search API requests until the user stops typing for 350ms.
  useEffect(() => {
    const timer = setTimeout(() => {
      const trimmedSearch = searchInput.trim();
      if (trimmedSearch !== debouncedSearch) {
        setDebouncedSearch(trimmedSearch);
        setPage(1);
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  // Fetches the current page of applications matching the active search, status, and sort filters.
  const fetchApplications = useCallback(async () => {
    // Cancel any previous in-flight list request so older responses cannot overwrite newer state.
    if (activeFetchControllerRef.current) {
      activeFetchControllerRef.current.abort();
    }

    const controller = new AbortController();
    activeFetchControllerRef.current = controller;

    setIsLoading(true);
    setErrorMessage('');

    try {
      const isBoard = viewMode === 'board';
      const params = {
        page: isBoard ? 1 : page,
        limit: isBoard ? BOARD_PAGE_SIZE : PAGE_SIZE,
        sort: sortBy,
      };

      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      // Board view always shows all five status columns, so only apply status filtering in list view.
      if (!isBoard && statusFilter) {
        params.status = statusFilter;
      }

      const response = await api.get('/applications', {
        params,
        signal: controller.signal,
      });
      setApplications(response.data.data);
      setTotal(response.data.total);
      setTotalPages(response.data.totalPages || 1);
    } catch (error) {
      if (error.code === 'ERR_CANCELED') {
        return;
      }
      const apiMessage = error.response?.data?.message;
      setErrorMessage(apiMessage || 'Failed to load applications. Please try again.');
    } finally {
      if (!controller.signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [viewMode, page, debouncedSearch, statusFilter, sortBy]);

  useEffect(() => {
    fetchApplications();
    return () => {
      if (activeFetchControllerRef.current) {
        activeFetchControllerRef.current.abort();
      }
    };
  }, [fetchApplications]);

  // Updates the status filter and resets pagination back to page 1.
  function handleStatusChange(newStatus) {
    setStatusFilter(newStatus);
    setPage(1);
  }

  // Updates the sort order and resets pagination back to page 1.
  function handleSortChange(newSort) {
    setSortBy(newSort);
    setPage(1);
  }

  // Resets all search and filter controls to their defaults.
  function handleClearFilters() {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setSortBy('newest');
    setPage(1);
  }

  // Opens the modal form in create mode with empty fields.
  function handleOpenCreateModal() {
    setEditingApplication(null);
    setIsModalOpen(true);
  }

  // Opens the modal form pre-filled with the selected application for editing.
  function handleOpenEditModal(application) {
    setEditingApplication(application);
    setIsModalOpen(true);
  }

  // Closes the create/edit modal and clears the active editing record.
  function handleCloseModal() {
    setIsModalOpen(false);
    setEditingApplication(null);
  }

  // Increments statsRefreshKey so StatsSection detects the prop change and re-fetches GET /api/stats.
  function refreshStats() {
    setStatsRefreshKey((prev) => prev + 1);
  }

  // Saves a new or edited application to the API, shows a toast, closes the modal, and refreshes list and stats.
  async function handleSaveApplication(formData) {
    try {
      if (editingApplication) {
        await api.put(`/applications/${editingApplication._id}`, formData);
      } else {
        await api.post('/applications', formData);
      }
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      showToast(apiMessage || 'Failed to save application.', 'error');
      throw error;
    }

    const message = editingApplication ? 'Application updated' : 'Application added';
    handleCloseModal();
    showToast(message, 'success');
    await fetchApplications();
    // Refresh stats after create or update so summary cards, chart, and follow-ups stay accurate.
    refreshStats();
  }

  // Switches between List and Board views, resets pagination, and saves the choice in localStorage.
  function handleViewModeChange(nextMode) {
    if (nextMode === viewMode) {
      return;
    }

    setViewMode(nextMode);
    setPage(1);

    try {
      localStorage.setItem(VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // Ignore storage errors so view switching still works in restricted browser contexts.
    }
  }

  // Updates a moved card's status optimistically, persists it, and rolls back with a toast on failure.
  async function handleMoveApplication(applicationId, newStatus) {
    // 1. Snapshot the current list so we can restore it if the API call fails.
    const previousApplications = applications;

    // 2. Optimistic update: move the card immediately in local state for instant drag-and-drop feedback.
    setApplications((prev) =>
      prev.map((application) =>
        application._id === applicationId
          ? { ...application, status: newStatus }
          : application
      )
    );

    try {
      // 3. Persist the new status to the backend.
      await api.put(`/applications/${applicationId}`, { status: newStatus });
      // 4. Refresh summary stats after a successful move so counts and the chart stay in sync.
      refreshStats();
    } catch (error) {
      // 5. Rollback: revert local state to the snapshot and notify the user if the server update failed.
      setApplications(previousApplications);
      const apiMessage = error.response?.data?.message;
      showToast(apiMessage || 'Failed to move application. Please try again.', 'error');
    }
  }

  // Exports all user applications to CSV while showing loading state and a result toast.
  async function handleExportCsv() {
    setIsExporting(true);

    try {
      const exportedCount = await exportApplicationsToCsv();
      if (exportedCount === 0) {
        showToast('No applications to export.', 'error');
      } else {
        showToast(
          `Exported ${exportedCount} ${exportedCount === 1 ? 'application' : 'applications'} to CSV.`,
          'success'
        );
      }
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      showToast(apiMessage || 'Failed to export applications. Please try again.', 'error');
    } finally {
      setIsExporting(false);
    }
  }

  // Deletes an application by ID, shows a toast, and refreshes both the application list and stats.
  async function handleDeleteApplication(applicationId) {
    setErrorMessage('');

    try {
      await api.delete(`/applications/${applicationId}`);
      showToast('Application deleted', 'success');

      // Step back one page if we just deleted the only remaining item on a later page in list view.
      if (viewMode === 'list' && applications.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await fetchApplications();
      }
      // Refresh stats after deletion so totals and chart counts drop immediately.
      refreshStats();
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      const message = apiMessage || 'Failed to delete application.';
      setErrorMessage(message);
      showToast(message, 'error');
    }
  }

  const isBoardView = viewMode === 'board';
  const hasActiveFilters = Boolean(debouncedSearch || (!isBoardView && statusFilter));
  const firstName = getFirstName(user);

  return (
    <div className="dashboard-content">
      <header className="dashboard-header">
        <div>
          <p className="dashboard-greeting">
            {firstName ? `Welcome back, ${firstName}` : 'Welcome back'}
          </p>
          <h1>Applications</h1>
          <p className="dashboard-subtitle">
            Track your job and internship pipeline in one place.
          </p>
        </div>

        <div className="header-actions">
          <div className="view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === 'list' ? 'view-toggle-btn is-active' : 'view-toggle-btn'}
              onClick={() => handleViewModeChange('list')}
              aria-pressed={viewMode === 'list'}
            >
              <LayoutList size={15} aria-hidden="true" />
              <span>List</span>
            </button>
            <button
              type="button"
              className={viewMode === 'board' ? 'view-toggle-btn is-active' : 'view-toggle-btn'}
              onClick={() => handleViewModeChange('board')}
              aria-pressed={viewMode === 'board'}
            >
              <Kanban size={15} aria-hidden="true" />
              <span>Board</span>
            </button>
          </div>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportCsv}
            disabled={isExporting}
            aria-busy={isExporting}
          >
            {isExporting ? (
              <>
                <Spinner size="sm" />
                <span>Exporting...</span>
              </>
            ) : (
              <>
                <Download size={16} aria-hidden="true" />
                <span>Export CSV</span>
              </>
            )}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreateModal}
          >
            <Plus size={16} aria-hidden="true" />
            Add Application
          </button>
        </div>
      </header>

      <Suspense
        fallback={
          <section className="stats-section state-box">
            <Spinner label="Loading stats..." />
          </section>
        }
      >
        <StatsSection refreshTrigger={statsRefreshKey} />
      </Suspense>

      <FilterBar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        statusValue={statusFilter}
        onStatusChange={handleStatusChange}
        sortValue={sortBy}
        onSortChange={handleSortChange}
        showStatusFilter={!isBoardView}
      />

      {errorMessage && (
        <div className="error-banner error-row" role="alert">
          <span>{errorMessage}</span>
          <button type="button" className="btn-secondary" onClick={fetchApplications}>
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        isBoardView ? (
          <BoardSkeleton />
        ) : (
          <ApplicationSkeletonGrid count={PAGE_SIZE} />
        )
      ) : applications.length === 0 ? (
        <div className="state-box empty-state">
          <div className="empty-state-icon" aria-hidden="true">
            {hasActiveFilters ? <SearchX size={28} /> : <Briefcase size={28} />}
          </div>
          {hasActiveFilters ? (
            <>
              <h2 className="empty-state-title">No matching applications</h2>
              <p className="empty-state-text">
                Try adjusting your search query or clearing your active status filter.
              </p>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <h2 className="empty-state-title">No applications yet</h2>
              <p className="empty-state-text">
                Start building your pipeline by tracking your first job or internship application.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleOpenCreateModal}
              >
                <Plus size={16} aria-hidden="true" />
                Add your first application
              </button>
            </>
          )}
        </div>
      ) : isBoardView ? (
        <Suspense
          fallback={
            <div className="state-box">
              <Spinner label="Loading board..." />
            </div>
          }
        >
          <BoardView
            applications={applications}
            onStatusChange={handleMoveApplication}
            onEdit={handleOpenEditModal}
            onDelete={handleDeleteApplication}
          />
        </Suspense>
      ) : (
        <>
          <section className="applications-grid" aria-label="Applications list">
            {applications.map((application) => (
              <ApplicationCard
                key={application._id}
                application={application}
                onEdit={handleOpenEditModal}
                onDelete={handleDeleteApplication}
              />
            ))}
          </section>

          <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}

      {isModalOpen && (
        <ApplicationForm
          initialData={editingApplication}
          onSubmit={handleSaveApplication}
          onClose={handleCloseModal}
        />
      )}
    </div>
  );
}

export default DashboardPage;
