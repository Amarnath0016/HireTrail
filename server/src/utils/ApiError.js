// Custom error class for attaching HTTP status codes to API errors.

// Represents an expected application error with an HTTP status code and message.
class ApiError extends Error {
  // Stores the status code and message so the error middleware can send the right response.
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;

    // Keeps the stack trace focused on where the error was thrown rather than this constructor.
    Error.captureStackTrace(this, this.constructor);
  }
}

export default ApiError;
