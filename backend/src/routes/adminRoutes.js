const router = require('express').Router();
const { listCounters, createCounter, updateCounter } = require('../controllers/adminController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

router.get('/counters', requireAuth, requireRole(ROLES.ADMIN), listCounters);
router.post('/counters', requireAuth, requireRole(ROLES.ADMIN), createCounter);
router.patch('/counters/:id', requireAuth, requireRole(ROLES.ADMIN), updateCounter);

module.exports = router;
