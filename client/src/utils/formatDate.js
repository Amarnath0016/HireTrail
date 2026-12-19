// Formats an ISO date string into a readable short date for display.
function formatDisplayDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  return new Date(dateValue).toLocaleDateString();
}

export { formatDisplayDate };
export default formatDisplayDate;
