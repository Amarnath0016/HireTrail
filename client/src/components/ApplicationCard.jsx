// Displays a single job or internship application card with edit and delete confirmation controls.

import { useState } from 'react';

// Formats an ISO date string into a readable short date for display on the card.
function formatDisplayDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  return new Date(dateValue).toLocaleDateString();
}

// Component responsibility: renders one application summary card, status badge, and inline delete confirmation.
function ApplicationCard({ application, onEdit, onDelete }) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Confirms deletion with the parent handler and keeps the button disabled while the request runs.
  async function handleConfirmDelete() {
    setIsDeleting(true);
    try {
      await onDelete(application._id);
    } finally {
      setIsDeleting(false);
      setIsConfirmingDelete(false);
    }
  }

  return (
    <article className="application-card">
      <div className="card-header">
        <div>
          <h2 className="card-role">{application.role}</h2>
          <p className="card-company">{application.company}</p>
        </div>
        <span className={`status-badge status-${application.status}`}>
          {application.status}
        </span>
      </div>

      <div className="card-details">
        {application.location && <p>Location: {application.location}</p>}
        {application.salary && <p>Salary: {application.salary}</p>}
        {application.appliedDate && (
          <p>Applied: {formatDisplayDate(application.appliedDate)}</p>
        )}
        {application.followUpDate && (
          <p>Follow up: {formatDisplayDate(application.followUpDate)}</p>
        )}
        {application.jobLink && (
          <p>
            <a href={application.jobLink} target="_blank" rel="noreferrer">
              View job posting
            </a>
          </p>
        )}
      </div>

      {application.notes && <p className="card-notes">{application.notes}</p>}

      <div className="card-actions">
        {isConfirmingDelete ? (
          <div className="delete-confirm">
            <span>Delete this application?</span>
            <button
              type="button"
              className="btn-danger"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setIsConfirmingDelete(false)}
              disabled={isDeleting}
            >
              Cancel
            </button>
          </div>
        ) : (
          <>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onEdit(application)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn-danger-outline"
              onClick={() => setIsConfirmingDelete(true)}
            >
              Delete
            </button>
          </>
        )}
      </div>
    </article>
  );
}

export default ApplicationCard;
