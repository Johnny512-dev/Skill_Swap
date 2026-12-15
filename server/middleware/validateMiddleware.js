const { validationResult } = require('express-validator');
const { AppError } = require('./errorMiddleware');

/**
 * Checks express-validator results and throws a 400 AppError with field details.
 */
function handleValidation(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((e) => ({
      field: e.path,
      message: e.msg
    }));
    return next(new AppError(formatted[0].message, 400, formatted));
  }
  return next();
}

module.exports = {
  handleValidation
};
