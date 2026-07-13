const router = require('express').Router();
const { staffDashboard, adminDashboard } = require('../controllers/dashboardController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

router.get('/staff', requireAuth, staffDashboard);
router.get('/admin', requireAuth, requireRole(ROLES.ADMIN), adminDashboard);

module.exports = router;
