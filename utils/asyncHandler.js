// Wraps an async controller so thrown/rejected errors go to Express's error middleware
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}