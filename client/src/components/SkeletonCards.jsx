// Renders placeholder shimmer cards while applications or stats are loading.

// Displays skeleton application cards matching the dashboard grid dimensions.
function ApplicationSkeletonGrid({ count = 6 }) {
  const placeholders = Array.from({ length: count }, (_, index) => index);

  return (
    <section className="applications-grid" aria-label="Loading applications" aria-busy="true">
      {placeholders.map((item) => (
        <div key={item} className="skeleton-card" aria-hidden="true">
          <div className="skeleton-row">
            <div className="skeleton skeleton-avatar" />
            <div className="skeleton-heading-group">
              <div className="skeleton skeleton-line skeleton-title" />
              <div className="skeleton skeleton-line skeleton-subtitle" />
            </div>
            <div className="skeleton skeleton-badge" />
          </div>

          <div className="skeleton-body">
            <div className="skeleton skeleton-line skeleton-md" />
            <div className="skeleton skeleton-line skeleton-sm" />
            <div className="skeleton skeleton-line skeleton-lg" />
          </div>

          <div className="skeleton-actions">
            <div className="skeleton skeleton-btn" />
            <div className="skeleton skeleton-btn" />
          </div>
        </div>
      ))}
    </section>
  );
}

// Displays skeleton summary cards and panels while dashboard stats are loading.
function StatsSkeleton() {
  const statPlaceholders = [0, 1, 2, 3];

  return (
    <section className="stats-section" aria-label="Loading statistics" aria-busy="true">
      <div className="summary-cards">
        {statPlaceholders.map((item) => (
          <div key={item} className="summary-card skeleton-stat-card" aria-hidden="true">
            <div className="skeleton skeleton-stat-icon" />
            <div className="skeleton-heading-group">
              <div className="skeleton skeleton-line skeleton-sm" />
              <div className="skeleton skeleton-stat-value" />
            </div>
          </div>
        ))}
      </div>

      <div className="stats-panels" aria-hidden="true">
        <div className="stats-panel skeleton-panel" />
        <div className="stats-panel skeleton-panel" />
      </div>
    </section>
  );
}

// Displays five skeleton board columns while board view applications are loading.
function BoardSkeleton() {
  const columns = [0, 1, 2, 3, 4];

  return (
    <section className="board-columns" aria-label="Loading board" aria-busy="true">
      {columns.map((column) => (
        <div key={column} className="board-column" aria-hidden="true">
          <div className="board-column-header">
            <div className="skeleton skeleton-line skeleton-md" />
            <div className="skeleton skeleton-count" />
          </div>
          <div className="board-column-body">
            <div className="skeleton-card">
              <div className="skeleton skeleton-line skeleton-title" />
              <div className="skeleton skeleton-line skeleton-subtitle" />
              <div className="skeleton skeleton-line skeleton-lg" />
            </div>
            <div className="skeleton-card">
              <div className="skeleton skeleton-line skeleton-title" />
              <div className="skeleton skeleton-line skeleton-subtitle" />
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}

export { ApplicationSkeletonGrid, BoardSkeleton, StatsSkeleton };
