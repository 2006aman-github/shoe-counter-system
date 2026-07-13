const rateLimit = require('express-rate-limit');
const env = require('../config/env');

// General API limiter — generous, just to blunt abuse/runaway clients.
const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  max: env.rateLimit.max,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down and try again shortly.',
    code: 'RATE_LIMITED',
  },
});

// Stricter limiter for auth endpoints to slow down credential guessing.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many login attempts. Please wait a few minutes and try again.',
    code: 'RATE_LIMITED_AUTH',
  },
});

module.exports = { apiLimiter, authLimiter };
