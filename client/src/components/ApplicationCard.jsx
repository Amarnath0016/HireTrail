// Displays a single job or internship application card with status dot, urgency tag, and edit/delete controls.

import { Banknote, Calendar, Clock, ExternalLink, MapPin } from 'lucide-react';
import { useState } from 'react';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Formats an ISO date string into a readable short date for display on the card.
function formatDisplayDate(dateValue) {
  if (!dateValue) {
    return '';
  }

  return new Date(dateValue).toLocaleDateString();
}

// Extracts the uppercase first letter of the company name for the circular card avatar.
function getCompanyInitial(company) {
  const trimmed = (company || '').trim();
  return trimmed ? trimmed[0].toUpperCase() : '?';
}

// Determines whether a follow-up date is overdue or due within 2 days using UTC calendar days.
function getFollowUpUrgency(followUpDate, status) {
  // Ignore follow-up urgency once an application reaches a final outcome (offer or rejected).
  if (!followUpDate || status === 'offer' || status === 'rejected') {
    return null;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const dueDate = new Date(followUpDate);
  const dueUtc = Date.UTC(dueDate.getUTCFullYear(), dueDate.getUTCMonth(), dueDate.getUTCDate());

  // Compare whole UTC days so date-only values for today count as "due soon" rather than overdue.
  const diffDays = Math.round((dueUtc - todayUtc) / MS_PER_DAY);

  if (diffDays < 0) {
    return 'overdue';
  }

  if (diffDays <= 2) {
    return 'due-soon';
  }

  return null;
}

// Component responsibility: renders one application card, status badge with dot, urgency tag, and inline delete confirmation.
function ApplicationCard({ application, onEdit, onDelete }) {
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const urgency = getFollowUpUrgency(application.followUpDate, application.status);
  const companyInitial = getCompanyInitial(application.company);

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
        <div className="card-identity">
          <span className="company-avatar" aria-hidden="true">
            {companyInitial}
          </span>
          <div className="card-heading">
            <h2 className="card-role">{application.role}</h2>
            <p className="card-company">{application.company}</p>
          </div>
        </div>

        <span className={`status-badge status-${application.status}`}>
          <span className="status-dot" aria-hidden="true" />
          {application.status}
        </span>
      </div>

      {urgency && (
        <div className="card-urgency-row">
          <span className={`urgency-tag urgency-${urgency}`}>
            <Clock size={12} aria-hidden="true" />
            {urgency === 'overdue' ? 'Overdue' : 'Due soon'}
          </span>
        </div>
      )}

      <div className="card-details">
        {application.location && (
          <p className="card-detail-row">
            <MapPin size={14} className="detail-icon" aria-hidden="true" />
            <span>{application.location}</span>
          </p>
        )}
        {application.salary && (
          <p className="card-detail-row">
            <Banknote size={14} className="detail-icon" aria-hidden="true" />
            <span>{application.salary}</span>
          </p>
        )}
        {application.appliedDate && (
          <p className="card-detail-row">
            <Calendar size={14} className="detail-icon" aria-hidden="true" />
            <span>Applied {formatDisplayDate(application.appliedDate)}</span>
          </p>
        )}
        {application.followUpDate && (
          <p className="card-detail-row">
            <Clock size={14} className="detail-icon" aria-hidden="true" />
            <span>Follow up {formatDisplayDate(application.followUpDate)}</span>
          </p>
        )}
        {application.jobLink && (
          <p className="card-detail-row">
            <ExternalLink size={14} className="detail-icon" aria-hidden="true" />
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
              className="btn btn-danger btn-sm"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Confirm'}
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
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
              className="btn btn-secondary btn-sm"
              onClick={() => onEdit(application)}
            >
              Edit
            </button>
            <button
              type="button"
              className="btn btn-danger-outline btn-sm"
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

export { formatDisplayDate, getCompanyInitial, getFollowUpUrgency };
export default ApplicationCard;
