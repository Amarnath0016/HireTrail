// Registration page with split desktop layout, input icons, password toggle, and inline field errors.

import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import AuthBrandPanel from '../components/AuthBrandPanel.jsx';
import Spinner from '../components/Spinner.jsx';
import ThemeToggle from '../components/ThemeToggle.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validates the registration inputs using the existing rules and returns errors keyed by field name.
function validateRegisterForm(name, email, password) {
  const errors = {};

  if (!name.trim()) {
    errors.name = 'Please enter your name.';
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    errors.email = 'Please enter a valid email address.';
  }

  if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.';
  }

  return errors;
}

// Renders the split sign-up page and redirects to the dashboard after account creation.
function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, isLoading, register } = useAuth();
  const navigate = useNavigate();

  // Wait for the initial /auth/me check before flashing the form to signed-in users.
  if (isLoading) {
    return <Spinner size="lg" label="Loading..." fullScreen />;
  }

  // Redirect already signed-in users away from registration to the dashboard.
  if (user) {
    return <Navigate to="/" replace />;
  }

  // Clears a field's inline validation message as soon as the user edits that input.
  function clearFieldError(fieldName) {
    setFieldErrors((prev) => {
      if (!prev[fieldName]) {
        return prev;
      }
      const next = { ...prev };
      delete next[fieldName];
      return next;
    });
  }

  // Validates fields inline, registers the user, displays API errors, and redirects on success.
  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage('');

    // Validate locally and map each error to its matching input instead of a single banner.
    const validationErrors = validateRegisterForm(name, email, password);
    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);

    try {
      await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      setErrorMessage(apiMessage || 'Unable to create account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-split-page">
      <AuthBrandPanel />

      <div className="auth-form-panel">
        <div className="auth-theme-toggle">
          <ThemeToggle />
        </div>
        <section className="auth-card" aria-labelledby="register-heading">
          <h1 id="register-heading" className="auth-title">
            Create your HireTrail account
          </h1>
          <p className="auth-subtitle">Start tracking your job and internship applications.</p>

          {errorMessage && (
            <div className="error-banner" role="alert">
              {errorMessage}
            </div>
          )}

          {/* Use noValidate so React renders consistent inline field errors instead of native tooltips. */}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="register-name">Name</label>
              <div className="input-wrapper">
                <User className="input-icon" size={16} aria-hidden="true" />
                <input
                  id="register-name"
                  type="text"
                  className={fieldErrors.name ? 'input has-left-icon input-error' : 'input has-left-icon'}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    clearFieldError('name');
                  }}
                  placeholder="Your full name"
                  autoComplete="name"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? 'register-name-error' : undefined}
                  required
                />
              </div>
              {fieldErrors.name && (
                <p id="register-name-error" className="field-error" role="alert">
                  {fieldErrors.name}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="register-email">Email</label>
              <div className="input-wrapper">
                <Mail className="input-icon" size={16} aria-hidden="true" />
                <input
                  id="register-email"
                  type="email"
                  className={fieldErrors.email ? 'input has-left-icon input-error' : 'input has-left-icon'}
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearFieldError('email');
                  }}
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={fieldErrors.email ? 'register-email-error' : undefined}
                  required
                />
              </div>
              {fieldErrors.email && (
                <p id="register-email-error" className="field-error" role="alert">
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <div className="form-group">
              <label htmlFor="register-password">Password</label>
              <div className="input-wrapper">
                <Lock className="input-icon" size={16} aria-hidden="true" />
                <input
                  id="register-password"
                  type={showPassword ? 'text' : 'password'}
                  className={
                    fieldErrors.password
                      ? 'input has-left-icon has-right-action input-error'
                      : 'input has-left-icon has-right-action'
                  }
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearFieldError('password');
                  }}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'register-password-error' : undefined}
                  required
                />
                <button
                  type="button"
                  className="input-action-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  disabled={isSubmitting}
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p id="register-password-error" className="field-error" role="alert">
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <button
              className="btn btn-primary"
              type="submit"
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Spinner size="sm" />
                  <span>Creating account...</span>
                </>
              ) : (
                'Create account'
              )}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </section>
      </div>
    </main>
  );
}

export default RegisterPage;
