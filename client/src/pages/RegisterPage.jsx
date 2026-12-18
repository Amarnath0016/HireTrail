// Placeholder registration page wired to React Router for creating a new account.

import { Link } from 'react-router-dom';

// Renders the registration view with a link back to login.
function RegisterPage() {
  return (
    <main className="app-container">
      <h1>Register</h1>
      <p>Create a HireTrail account to track your job and internship applications.</p>
      <p>
        Already have an account? <Link to="/login">Login</Link>
      </p>
    </main>
  );
}

export default RegisterPage;
