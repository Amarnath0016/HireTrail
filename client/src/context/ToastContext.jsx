// Lightweight toast notification context and hook for success and error feedback.

import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const TOAST_DURATION_MS = 3500;
const ToastContext = createContext(null);

// Returns toast helper functions so components can trigger notifications without prop drilling.
function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }

  return context;
}

// Manages active toast items, auto-dismiss timers, and renders the floating toast stack.
function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef({});
  const nextIdRef = useRef(1);

  // Removes a toast by ID and clears its pending auto-dismiss timer if one exists.
  const dismissToast = useCallback((id) => {
    if (timersRef.current[id]) {
      clearTimeout(timersRef.current[id]);
      delete timersRef.current[id];
    }

    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  // Adds a new success or error toast and schedules automatic removal after a short delay.
  const showToast = useCallback(
    (message, type = 'success') => {
      const id = nextIdRef.current++;
      setToasts((prev) => [...prev, { id, message, type }]);

      timersRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, TOAST_DURATION_MS);
    },
    [dismissToast]
  );

  // Clear any active timers on unmount so callbacks never run after the provider disappears.
  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      Object.values(timers).forEach((timerId) => clearTimeout(timerId));
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, dismissToast }}>
      {children}

      {toasts.length > 0 && (
        <div className="toast-container" aria-live="polite" aria-relevant="additions">
          {toasts.map((toast) => {
            const isError = toast.type === 'error';
            return (
              <div
                key={toast.id}
                className={`toast toast-${isError ? 'error' : 'success'}`}
                role={isError ? 'alert' : 'status'}
              >
                <span className="toast-icon" aria-hidden="true">
                  {isError ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
                </span>
                <span className="toast-message">{toast.message}</span>
                <button
                  type="button"
                  className="toast-close"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}

export { ToastProvider, useToast };
