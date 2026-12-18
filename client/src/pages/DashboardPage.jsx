// Protected dashboard page shown to authenticated users.

import { useAuth } from '../context/AuthContext.jsx';

// Displays the signed-in user's dashboard shell and a logout control.
function DashboardPage() {
  const { user, logout } = useAuth();

  return (
    <main className="app-container">
      <h1>HireTrail Dashboard</h1>
      <p>Signed in as {user?.name || user?.email}.</p>
      <button type="button" onClick={logout}>
        Logout
      </button>
    </main>
  );
}

export default DashboardPage;
