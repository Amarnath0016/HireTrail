// Compact card rendered inside Kanban board columns.

import { Clock, Pencil } from 'lucide-react';
import {
  formatDisplayDate,
  getCompanyInitial,
  getFollowUpUrgency,
} from './ApplicationCard.jsx';

// Displays a concise application card with avatar, role, company, follow-up chip, and urgency tag.
function BoardCard({ application, onEdit }) {
  const companyInitial = getCompanyInitial(application.company);
  const urgency = getFollowUpUrgency(application.followUpDate, application.status);

  return (
    <article className="board-card">
      <div className="board-card-top">
        <div className="board-card-identity">
          <span className="company-avatar board-card-avatar" aria-hidden="true">
            {companyInitial}
          </span>
          <div className="board-card-heading">
            <h3 className="board-card-role">{application.role}</h3>
            <p className="board-card-company">{application.company}</p>
          </div>
        </div>

        <button
          type="button"
          className="board-card-edit"
          onClick={() => onEdit(application)}
          aria-label={`Edit ${application.role} at ${application.company}`}
        >
          <Pencil size={13} aria-hidden="true" />
        </button>
      </div>

      {(application.followUpDate || urgency) && (
        <div className="board-card-meta">
          {application.followUpDate && (
            <span className={`followup-chip followup-chip-${application.status}`}>
              <Clock size={11} aria-hidden="true" />
              {formatDisplayDate(application.followUpDate)}
            </span>
          )}

          {urgency && (
            <span className={`urgency-tag urgency-${urgency}`}>
              {urgency === 'overdue' ? 'Overdue' : 'Due soon'}
            </span>
          )}
        </div>
      )}
    </article>
  );
}

export default BoardCard;
