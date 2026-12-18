// Provides authentication state (user, token) and auth actions across the React app.

import { createContext, useContext, useEffect, useState } from 'react';
import api, { TOKEN_STORAGE_KEY } from '../api/axios.js';

const AuthContext = createContext(null);

// Wraps the app to manage login, registration, logout, and JWT persistence in localStorage.
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [isLoading, setIsLoading] = useState(Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));

  // Restores the logged-in user on app load when a token is already saved in localStorage.
  useEffect(() => {
    // Token flow: if a token was saved in a previous session, call GET /auth/me.
    // The Axios interceptor attaches the token from localStorage automatically.
    async function restoreUserSession() {
      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY);

      if (!savedToken) {
        setIsLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        setUser(response.data.user);
      } catch (error) {
        // Clear stale or invalid tokens so the user is cleanly sent to login.
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setToken(null);
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    }

    restoreUserSession();
  }, []);

  // Persists the JWT in localStorage and updates React state after login or registration.
  function saveSession(authData) {
    // Token flow: store the token in localStorage so the Axios interceptor can read it
    // on future requests and the session survives page refreshes.
    localStorage.setItem(TOKEN_STORAGE_KEY, authData.token);
    setToken(authData.token);
    setUser(authData.user);
  }

  // Authenticates an existing user and stores the returned JWT and user profile.
  async function login(email, password) {
    const response = await api.post('/auth/login', { email, password });
    saveSession(response.data);
    return response.data.user;
  }

  // Creates a new user account and stores the returned JWT and user profile.
  async function register(name, email, password) {
    const response = await api.post('/auth/register', { name, email, password });
    saveSession(response.data);
    return response.data.user;
  }

  // Clears the saved JWT from localStorage and resets authentication state.
  function logout() {
    // Token flow: removing the token from localStorage stops the Axios interceptor
    // from sending Authorization headers on subsequent requests.
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }

  const value = {
    user,
    token,
    isLoading,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Exposes authentication state and actions to child components inside AuthProvider.
function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }

  return context;
}

export { AuthProvider, useAuth };
