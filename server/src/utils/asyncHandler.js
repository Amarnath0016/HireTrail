// Wraps async route handlers so thrown errors and rejected promises reach Express error middleware.

// Returns a middleware function that forwards async errors from handlerFn to Express next().
function asyncHandler(handlerFn) {
  // Runs the route handler and passes any failure to next() so routes do not need repetitive try/catch blocks.
  return async function wrappedHandler(req, res, next) {
    try {
      await handlerFn(req, res, next);
    } catch (error) {
      next(error);
    }
  };
}

export default asyncHandler;
