const jwt = require('jsonwebtoken');
const env = require('../config/env');
const ApiError = require('../utils/ApiError');
const User = require('../models/User');
const asyncHandler = require('./asyncHandler');

// Verifies the short-lived access token sent as a Bearer header or cookie.
const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization;
  const token =
    (header && header.startsWith('Bearer ') && header.split(' ')[1]) ||
    req.cookies?.accessToken ||
    null;

  if (!token) {
    throw ApiError.unauthorized('Please log in to continue.', 'NO_TOKEN');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.accessSecret);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw ApiError.unauthorized('Your session has expired. Please log in again.', 'TOKEN_EXPIRED');
    }
    throw ApiError.unauthorized('Your session is invalid. Please log in again.', 'TOKEN_INVALID');
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw ApiError.unauthorized('This account is no longer active.', 'ACCOUNT_INACTIVE');
  }
  if (user.tokenVersion !== payload.tv) {
    throw ApiError.unauthorized('Your session has been signed out remotely. Please log in again.', 'TOKEN_REVOKED');
  }

  req.user = user;
  next();
});

// Role gate — usage: requireRole('admin')
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(ApiError.forbidden());
  }
  next();
};

module.exports = { requireAuth, requireRole };
