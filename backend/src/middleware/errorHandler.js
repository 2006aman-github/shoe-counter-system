const ApiError = require('../utils/ApiError');
const logger = require('../utils/logger');
const env = require('../config/env');

// 404 for unmatched routes
function notFoundHandler(req, res, next) {
  next(ApiError.notFound(`Route ${req.originalUrl} does not exist.`, 'ROUTE_NOT_FOUND'));
}

// Central error handler — every error in the app funnels through here so the
// frontend always receives the same predictable, human-friendly shape.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let { statusCode, message, code } = err;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = Object.values(err.errors).map((e) => e.message).join(' ');
  } else if (err.code === 11000) {
    // Mongo duplicate key — happens for race conditions our partial unique
    // indexes are designed to catch (double deposit, double claim, etc).
    statusCode = 409;
    code = 'DUPLICATE';
    message = 'This action conflicts with an existing record. Please refresh and try again.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'That reference looks invalid.';
  } else if (!statusCode) {
    statusCode = 500;
    code = code || 'INTERNAL_ERROR';
    message = 'Something went wrong on our side. Please try again.';
  }

  if (statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} - ${err.message}`, { stack: err.stack });
  } else {
    logger.warn(`${req.method} ${req.originalUrl} - ${message}`);
  }

  res.status(statusCode).json({
    success: false,
    message,
    code: code || 'ERROR',
    ...(env.nodeEnv === 'development' && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
