// Placeholder login page wired to React Router for user sign-in.

import { Link } from 'react-router-dom';

// Renders the login view with a link to account registration.
function LoginPage() {
  return (
    <main className="app-container">
      <h1>Login</h1>
      <p>Sign in to access your HireTrail applications.</p>
      <p>
        Need an account? <Link to="/register">Register</Link>
      </p>
    </main>
  );
}

export default LoginPage;
