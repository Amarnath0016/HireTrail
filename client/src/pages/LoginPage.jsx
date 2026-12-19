// Login page with a controlled form, client-side validation, and API error handling.

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validates the login inputs on the client before sending a request to the API.
function validateLoginForm(email, password) {
  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Please enter a valid email address.';
  }

  if (password.length < 6) {
    return 'Password must be at least 6 characters.';
  }

  return '';
}

// Renders the sign-in form and redirects to the dashboard when authentication succeeds.
function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { user, isLoading, login } = useAuth();
  const navigate = useNavigate();

  // Wait for the initial /auth/me check before flashing the login form to signed-in users.
  if (isLoading) {
    return <Spinner size="lg" label="Loading..." fullScreen />;
  }

  // Redirect already signed-in users away from the login page to the dashboard.
  if (user) {
    return <Navigate to="/" replace />;
  }

  // Validates form fields, calls the login API, shows errors if any, and redirects on success.
  async function handleSubmit(event) {
    // Prevent the browser from reloading the page on form submission.
    event.preventDefault();
    setErrorMessage('');

    // Run client-side validation before making a network call.
    const validationError = validateLoginForm(email, password);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      // Send credentials through AuthContext, which saves the JWT and user on success.
      await login(email.trim(), password);
      navigate('/', { replace: true });
    } catch (error) {
      const apiMessage = error.response?.data?.message;
      setErrorMessage(apiMessage || 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1 className="auth-title">Sign in to HireTrail</h1>
        <p className="auth-subtitle">Track your job and internship applications.</p>

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
          </div>
        )}

        {/* Use noValidate so our React validation handles all error messages consistently. */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete="current-password"
              disabled={isSubmitting}
              required
            />
          </div>

          <button className="btn-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="auth-footer">
          Need an account? <Link to="/register">Register</Link>
        </p>
      </section>
    </main>
  );
}

export default LoginPage;
