// Configures a shared Axios instance with the API base URL and JWT request interceptor.

import axios from 'axios';

const TOKEN_STORAGE_KEY = 'hiretrail_token';

const api = axios.create({
  baseURL: import.meta.env?.VITE_API_URL || '/api',
});

// Attaches the saved JWT to every outgoing request before it is sent to the server.
function attachAuthToken(config) {
  // Token flow: after login or registration, AuthContext writes the JWT to localStorage.
  // Before any API request leaves the browser, this interceptor reads that token and
  // sets the Authorization header so protected backend routes can authenticate the user.
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
}

api.interceptors.request.use(attachAuthToken);

export { TOKEN_STORAGE_KEY };
export default api;
