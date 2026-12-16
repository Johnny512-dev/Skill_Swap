/**
 * Custom application error with HTTP status code.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Wraps async Express route handlers so thrown errors are forwarded to errorHandler.
 */
function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve().then(() => fn(req, res, next)).catch(next);
  };
}

/**
 * 404 handler for unknown API routes.
 */
function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`
  });
}

/**
 * Maps SQL Server custom THROW error numbers (50000+) and constraint error codes
 * to clean, user-friendly HTTP responses.
 */
function mapSqlError(err) {
  const num = err.number || err.originalError?.info?.number;
  const msg = err.message || 'Database operation failed.';

  // Custom stored procedure errors thrown via THROW 500xx
  if (num >= 50000 && num < 51000) {
    const conflictCodes = new Set([50004, 50005, 50018, 50019, 50026, 50027]);
    const forbiddenCodes = new Set([50021, 50031]);
    const notFoundCodes = new Set([50020, 50030]);

    if (conflictCodes.has(num)) return new AppError(msg, 409);
    if (forbiddenCodes.has(num)) return new AppError(msg, 403);
    if (notFoundCodes.has(num)) return new AppError(msg, 404);
    return new AppError(msg, 400);
  }

  // Unique index / unique constraint violation
  if (num === 2627 || num === 2601) {
    return new AppError('A duplicate record already exists for this unique field.', 409);
  }

  // Foreign key / check constraint violation
  if (num === 547) {
    return new AppError('Operation violates a database relationship or validation constraint.', 400);
  }

  // Trigger RAISERROR (e.g., TR_Reviews_ValidateCompletedBooking)
  if (num === 50000) {
    return new AppError(msg, 400);
  }

  return null;
}

/**
 * Centralized Express error-handling middleware.
 */
function errorHandler(err, req, res, _next) {
  if (res.headersSent) return _next(err);
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { errors: err.details } : {})
    });
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({
      success: false,
      message: 'Your session is invalid or has expired. Please log in again.'
    });
  }

  const mappedSql = mapSqlError(err);
  if (mappedSql) {
    return res.status(mappedSql.statusCode).json({
      success: false,
      message: mappedSql.message
    });
  }

  console.error('[Unhandled Server Error]', err);
  const isDev = process.env.NODE_ENV !== 'production';
  return res.status(err.statusCode || 500).json({
    success: false,
    message: isDev ? (err.message || 'Internal server error') : 'An unexpected server error occurred.'
  });
}

module.exports = {
  AppError,
  asyncHandler,
  notFoundHandler,
  errorHandler
};
