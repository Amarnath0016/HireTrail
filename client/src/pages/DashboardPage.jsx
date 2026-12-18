// Protected dashboard page that coordinates fetching, filtering, creating, editing, and deleting applications.

import { useCallback, useEffect, useRef, useState } from 'react';
import api from '../api/axios.js';
import ApplicationCard from '../components/ApplicationCard.jsx';
import ApplicationForm from '../components/ApplicationForm.jsx';
import FilterBar from '../components/FilterBar.jsx';
import Pagination from '../components/Pagination.jsx';
import StatsSection from '../components/StatsSection.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const PAGE_SIZE = 6;

// Component responsibility: manages dashboard state and connects ApplicationCard, ApplicationForm, FilterBar, and Pagination.
function DashboardPage() {
  const { user, logout } = useAuth();

  const [applications, setApplications] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  const [isLoading, setIsLoading] = useState(true);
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
      const params = {
        page,
        limit: PAGE_SIZE,
        sort: sortBy,
      };

      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      if (statusFilter) {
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
  }, [page, debouncedSearch, statusFilter, sortBy]);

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

  // Saves a new or edited application to the API, closes the modal, and refreshes both list and stats.
  async function handleSaveApplication(formData) {
    if (editingApplication) {
      await api.put(`/applications/${editingApplication._id}`, formData);
    } else {
      await api.post('/applications', formData);
    }

    handleCloseModal();
    await fetchApplications();
    // Refresh stats after create or update so summary cards, chart, and follow-ups stay accurate.
    refreshStats();
  }

  // Deletes an application by ID and refreshes both the application list and stats.
  async function handleDeleteApplication(applicationId) {
    setErrorMessage('');

    try {
      await api.delete(`/applications/${applicationId}`);

      // Step back one page if we just deleted the only remaining item on a later page.
      if (applications.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await fetchApplications();
      }
      // Refresh stats after deletion so totals and chart counts drop immediately.
      refreshStats();
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      setErrorMessage(apiMessage || 'Failed to delete application.');
    }
  }

  const hasActiveFilters = Boolean(debouncedSearch || statusFilter);

  return (
    <main className="dashboard-container">
      <header className="dashboard-header">
        <div>
          <h1>HireTrail</h1>
          <p className="dashboard-subtitle">
            Signed in as {user?.name || user?.email}
          </p>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className="btn-submit"
            onClick={handleOpenCreateModal}
          >
            Add Application
          </button>
          <button type="button" className="btn-secondary" onClick={logout}>
            Logout
          </button>
        </div>
      </header>

      <StatsSection refreshTrigger={statsRefreshKey} />

      <FilterBar
        searchValue={searchInput}
        onSearchChange={setSearchInput}
        statusValue={statusFilter}
        onStatusChange={handleStatusChange}
        sortValue={sortBy}
        onSortChange={handleSortChange}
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
        <div className="state-box">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="state-box">
          {hasActiveFilters ? (
            <>
              <p>No applications match your current search or filter.</p>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleClearFilters}
              >
                Clear filters
              </button>
            </>
          ) : (
            <>
              <p>You have not added any applications yet.</p>
              <button
                type="button"
                className="btn-submit"
                onClick={handleOpenCreateModal}
              >
                Add your first application
              </button>
            </>
          )}
        </div>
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
    </main>
  );
}

export default DashboardPage;
