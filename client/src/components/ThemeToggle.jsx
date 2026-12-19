// Reusable sun/moon icon button for switching between light and dark themes.

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

// Renders an accessible theme toggle button reflecting the current light or dark mode.
function ThemeToggle({ className = '' }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className={`btn btn-ghost btn-sm theme-toggle-btn ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}

export default ThemeToggle;
