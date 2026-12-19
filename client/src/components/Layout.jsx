// Shared page shell that wraps protected pages with the persistent Navbar and main container.

import Navbar from './Navbar.jsx';

// Renders the Navbar above protected view content inside a responsive layout container.
function Layout({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="layout-main">{children}</main>
    </div>
  );
}

export default Layout;
