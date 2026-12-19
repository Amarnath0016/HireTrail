// Filter bar component providing search, status filtering, and sorting controls.

import APPLICATION_STATUSES from '../constants/applicationStatuses.js';

// Component responsibility: renders controlled search, status filter, and sort inputs for the dashboard list.
function FilterBar({
  searchValue,
  onSearchChange,
  statusValue,
  onStatusChange,
  sortValue,
  onSortChange,
  showStatusFilter = true,
  showSort = true,
}) {
  const hasControls = showStatusFilter || showSort;

  return (
    <section className="filter-bar" aria-label="Filter applications">
      <div className="filter-search">
        <label htmlFor="search-input" className="sr-only">
          Search by company or role
        </label>
        <input
          id="search-input"
          type="search"
          value={searchValue}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search company or role..."
        />
      </div>

      {hasControls && (
        <div className="filter-controls">
          {showStatusFilter && (
            <select
              aria-label="Filter by status"
              value={statusValue}
              onChange={(event) => onStatusChange(event.target.value)}
            >
              <option value="">All statuses</option>
              {APPLICATION_STATUSES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}

          {showSort && (
            <select
              aria-label="Sort applications"
              value={sortValue}
              onChange={(event) => onSortChange(event.target.value)}
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="company">Company (A-Z)</option>
              <option value="-company">Company (Z-A)</option>
              <option value="followUpDate">Follow-up date</option>
            </select>
          )}
        </div>
      )}
    </section>
  );
}

export default FilterBar;
