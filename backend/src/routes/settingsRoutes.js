const router = require('express').Router();
const { getSettings, updateSettings } = require('../controllers/settingsController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

router.get('/', requireAuth, requireRole(ROLES.ADMIN), getSettings);
router.put('/', requireAuth, requireRole(ROLES.ADMIN), updateSettings);

module.exports = router;
