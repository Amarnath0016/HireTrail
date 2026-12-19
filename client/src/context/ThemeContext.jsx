// Manages light/dark theme state, system preference fallback, and localStorage persistence.

import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const THEME_STORAGE_KEY = 'hiretrail_theme';
const ThemeContext = createContext(null);

// Reads the saved theme from localStorage, falling back to the OS prefers-color-scheme setting.
function getInitialTheme() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      return savedTheme;
    }
  } catch {
    // Ignore storage errors and fall back to system preference.
  }

  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  return 'light';
}

// Exposes the active theme and toggleTheme helper to components inside ThemeProvider.
function useTheme() {
  const context = useContext(ThemeContext);

  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }

  return context;
}

// Syncs the chosen theme onto <html data-theme="..."> and persists updates in localStorage.
function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  // Persist every theme change: write to localStorage so reloads keep the user's choice,
  // and mirror it onto the root <html> element so CSS variables switch immediately.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.style.colorScheme = theme;

    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors in restricted browser contexts.
    }
  }, [theme]);

  // Switches between light and dark themes.
  const toggleTheme = useCallback(() => {
    setTheme((prevTheme) => (prevTheme === 'dark' ? 'light' : 'dark'));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export { THEME_STORAGE_KEY, ThemeProvider, useTheme };
