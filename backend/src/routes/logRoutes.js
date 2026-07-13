const router = require('express').Router();
const { listLogs } = require('../controllers/logController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

router.get('/', requireAuth, requireRole(ROLES.ADMIN), listLogs);

module.exports = router;
