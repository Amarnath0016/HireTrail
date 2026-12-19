// Top navigation bar displaying the HireTrail brand, user initials avatar, and logout button.

import { Compass, LogOut } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import ThemeToggle from './ThemeToggle.jsx';

// Builds up to two uppercase initials from the user's name or email for the avatar circle.
function getUserInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);

  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }

  return source.slice(0, 2).toUpperCase();
}

// Renders the sticky app header with brand mark, signed-in user identity, and sign-out action.
function Navbar() {
  const { user, logout } = useAuth();
  const displayName = user?.name || user?.email || 'Account';
  const initials = getUserInitials(user?.name, user?.email);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand" aria-label="HireTrail home">
          <span className="navbar-logo-icon" aria-hidden="true">
            <Compass size={18} strokeWidth={2.25} />
          </span>
          <span className="navbar-wordmark">HireTrail</span>
        </Link>

        <div className="navbar-user">
          <ThemeToggle />

          <div className="user-pill">
            <span className="user-avatar" aria-hidden="true">
              {initials}
            </span>
            <span className="user-name">{displayName}</span>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={logout}
            aria-label="Logout"
          >
            <LogOut size={16} aria-hidden="true" />
            <span className="navbar-logout-text">Logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}

export default Navbar;
