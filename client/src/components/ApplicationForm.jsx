// Modal form component for creating a new application or editing an existing one.

import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import APPLICATION_STATUSES from '../constants/applicationStatuses.js';

const FOCUSABLE_SELECTOR =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// Converts an ISO date string into YYYY-MM-DD format for HTML date inputs.
function toDateInputValue(dateValue) {
  if (!dateValue) {
    return '';
  }

  return String(dateValue).slice(0, 10);
}

// Builds the initial form values from an existing application or blank defaults.
function buildInitialFormData(application) {
  return {
    company: application?.company || '',
    role: application?.role || '',
    status: application?.status || 'wishlist',
    jobLink: application?.jobLink || '',
    location: application?.location || '',
    salary: application?.salary || '',
    appliedDate: toDateInputValue(application?.appliedDate),
    followUpDate: toDateInputValue(application?.followUpDate),
    notes: application?.notes || '',
  };
}

// Checks that a non-empty jobLink is a valid http or https URL.
function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

// Component responsibility: renders a modal form to create or edit an application with validation and loading state.
function ApplicationForm({ initialData, onSubmit, onClose }) {
  const [formData, setFormData] = useState(() => buildInitialFormData(initialData));
  const [errorMessage, setErrorMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const modalRef = useRef(null);

  const isEditMode = Boolean(initialData?._id);

  // Sync form fields whenever the modal switches between creating and editing an item.
  useEffect(() => {
    setFormData(buildInitialFormData(initialData));
    setErrorMessage('');
  }, [initialData]);

  // Traps keyboard focus inside the dialog, closes on Escape, and restores focus when closed.
  useEffect(() => {
    const previouslyFocused = document.activeElement;
    const modalElement = modalRef.current;

    if (modalElement) {
      const firstInput = modalElement.querySelector('input, select, textarea, button');
      firstInput?.focus();
    }

    // Intercepts Escape to close and Tab/Shift+Tab to wrap focus between the modal edges.
    function handleKeyDown(event) {
      if (event.key === 'Escape' && !isSaving) {
        onClose();
        return;
      }

      if (event.key !== 'Tab' || !modalElement) {
        return;
      }

      const focusable = Array.from(modalElement.querySelectorAll(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus();
      }
    };
  }, [onClose, isSaving]);

  // Updates a single form field by its input name attribute.
  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  }

  // Validates required inputs, submits the payload to the parent handler, and shows API errors if any.
  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    if (!formData.company.trim() || !formData.role.trim()) {
      setErrorMessage('Company and role are required.');
      return;
    }

    const trimmedJobLink = formData.jobLink.trim();
    if (trimmedJobLink && !isValidHttpUrl(trimmedJobLink)) {
      setErrorMessage('Job link must be a valid http:// or https:// URL.');
      return;
    }

    if (
      formData.appliedDate &&
      formData.followUpDate &&
      formData.followUpDate < formData.appliedDate
    ) {
      setErrorMessage('Follow-up date cannot be earlier than the applied date.');
      return;
    }

    setIsSaving(true);

    try {
      await onSubmit({
        company: formData.company.trim(),
        role: formData.role.trim(),
        status: formData.status,
        jobLink: formData.jobLink.trim(),
        location: formData.location.trim(),
        salary: formData.salary.trim(),
        appliedDate: formData.appliedDate,
        followUpDate: formData.followUpDate,
        notes: formData.notes.trim(),
      });
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      setErrorMessage(apiMessage || 'Failed to save application. Please try again.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="application-modal-title"
      onClick={(event) => {
        if (event.target === event.currentTarget && !isSaving) {
          onClose();
        }
      }}
    >
      <div className="modal-card" ref={modalRef}>
        <div className="modal-header">
          <h2 id="application-modal-title">
            {isEditMode ? 'Edit Application' : 'Add Application'}
          </h2>
          <button
            type="button"
            className="btn-close"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close modal"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
          </div>
        )}

        {/* Use noValidate so React validation controls error display consistently. */}
        <form className="modal-form" onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="form-group">
              <label htmlFor="app-company">Company *</label>
              <input
                id="app-company"
                name="company"
                type="text"
                value={formData.company}
                onChange={handleChange}
                placeholder="e.g. Stripe"
                disabled={isSaving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="app-role">Role *</label>
              <input
                id="app-role"
                name="role"
                type="text"
                value={formData.role}
                onChange={handleChange}
                placeholder="e.g. Software Engineer Intern"
                disabled={isSaving}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="app-status">Status</label>
              <select
                id="app-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                disabled={isSaving}
              >
                {APPLICATION_STATUSES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="app-location">Location</label>
              <input
                id="app-location"
                name="location"
                type="text"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. Remote or San Francisco"
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="app-salary">Salary / Pay</label>
              <input
                id="app-salary"
                name="salary"
                type="text"
                value={formData.salary}
                onChange={handleChange}
                placeholder="e.g. $45/hr or $120k"
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="app-jobLink">Job Link</label>
              <input
                id="app-jobLink"
                name="jobLink"
                type="url"
                value={formData.jobLink}
                onChange={handleChange}
                placeholder="https://company.com/jobs/123"
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="app-appliedDate">Applied Date</label>
              <input
                id="app-appliedDate"
                name="appliedDate"
                type="date"
                value={formData.appliedDate}
                onChange={handleChange}
                disabled={isSaving}
              />
            </div>

            <div className="form-group">
              <label htmlFor="app-followUpDate">Follow-Up Date</label>
              <input
                id="app-followUpDate"
                name="followUpDate"
                type="date"
                value={formData.followUpDate}
                onChange={handleChange}
                disabled={isSaving}
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="app-notes">Notes</label>
            <textarea
              id="app-notes"
              name="notes"
              rows="3"
              value={formData.notes}
              onChange={handleChange}
              placeholder="Recruiter contact, interview prep, referral details..."
              disabled={isSaving}
            />
          </div>

          <div className="modal-actions">
            <button
              type="button"
              className="btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button type="submit" className="btn-submit" disabled={isSaving}>
              {isSaving ? 'Saving...' : isEditMode ? 'Save Changes' : 'Create Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ApplicationForm;
