const ApiError = require('../utils/ApiError');

/**
 * Takes a Joi-like schema object { body?, params?, query? } where each value
 * exposes a .validate(data) method (we implement a minimal validator in
 * validation/* to avoid an extra dependency) and validates the request.
 */
const validate = (schema) => (req, res, next) => {
  const errors = [];

  ['body', 'params', 'query'].forEach((key) => {
    if (schema[key]) {
      const result = schema[key](req[key] || {});
      if (result.errors.length) {
        errors.push(...result.errors);
      } else {
        req[key] = result.value;
      }
    }
  });

  if (errors.length) {
    return next(ApiError.badRequest(errors.join(' '), 'VALIDATION_ERROR', errors));
  }
  next();
};

module.exports = validate;
