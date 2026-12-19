// Registration page with a controlled form, client-side validation, and API error handling.

import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import Spinner from '../components/Spinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validates the registration inputs on the client before sending a request to the API.
function validateRegisterForm(name, email, password) {
  if (!name.trim()) {
    return 'Please enter your name.';
  }

  if (!EMAIL_PATTERN.test(email.trim())) {
    return 'Please enter a valid email address.';
  }

  if (password.length < 6) {
    return 'Password must be at least 6 characters.';
  }

  return '';
}

// Renders the sign-up form and redirects to the dashboard after account creation.
function RegisterPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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

  // Validates form fields, registers the user, displays API errors, and redirects on success.
  async function handleSubmit(event) {
    // Prevent the default browser form submission from refreshing the page.
    event.preventDefault();
    setErrorMessage('');

    // Validate inputs locally so obvious mistakes do not hit the backend.
    const validationError = validateRegisterForm(name, email, password);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      // Create the account through AuthContext, which persists the JWT and sets user state.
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
    <main className="auth-page">
      <section className="auth-card">
        <h1 className="auth-title">Create your HireTrail account</h1>
        <p className="auth-subtitle">Start tracking your job and internship applications.</p>

        {errorMessage && (
          <div className="error-banner" role="alert">
            {errorMessage}
          </div>
        )}

        {/* Use noValidate so our React validation displays consistent inline error banners. */}
        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="register-name">Name</label>
            <input
              id="register-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              disabled={isSubmitting}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="register-email">Email</label>
            <input
              id="register-email"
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
            <label htmlFor="register-password">Password</label>
            <input
              id="register-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 6 characters"
              autoComplete="new-password"
              disabled={isSubmitting}
              required
            />
          </div>

          <button className="btn-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="auth-footer">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </section>
    </main>
  );
}

export default RegisterPage;
