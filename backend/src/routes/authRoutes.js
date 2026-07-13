const router = require('express').Router();
const { login, refresh, logout, logoutEverywhere, me } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { loginSchema } = require('../validation/authValidation');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/login', authLimiter, validate(loginSchema), login);
router.post('/refresh', authLimiter, refresh);
router.post('/logout', requireAuth, logout);
router.post('/logout-all', requireAuth, logoutEverywhere);
router.get('/me', requireAuth, me);

module.exports = router;
