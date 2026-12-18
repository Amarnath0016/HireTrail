// Pagination component for navigating between pages of applications.

// Component responsibility: renders page status and previous/next navigation buttons when multiple pages exist.
function Pagination({ page, totalPages, total, onPageChange }) {
  if (totalPages <= 1) {
    return null;
  }

  return (
    <nav className="pagination" aria-label="Applications pagination">
      <button
        type="button"
        className="btn-secondary"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        Previous
      </button>

      <span className="pagination-info">
        Page {page} of {totalPages} ({total} total)
      </span>

      <button
        type="button"
        className="btn-secondary"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next
      </button>
    </nav>
  );
}

export default Pagination;
