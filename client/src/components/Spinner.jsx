// Reusable loading spinner component with optional status label text.

// Renders an accessible animated spinner indicator in small, medium, or large sizes.
function Spinner({ size = 'md', label = '', fullScreen = false }) {
  const sizeClass =
    size === 'sm' ? 'spinner-sm' : size === 'lg' ? 'spinner-lg' : '';

  const content = (
    <span className="spinner-wrapper" role="status" aria-live="polite">
      <span className={`spinner ${sizeClass}`.trim()} aria-hidden="true" />
      {label ? (
        <span className="spinner-label">{label}</span>
      ) : (
        <span className="sr-only">Loading...</span>
      )}
    </span>
  );

  if (fullScreen) {
    return <div className="spinner-fullscreen">{content}</div>;
  }

  return content;
}

export default Spinner;
