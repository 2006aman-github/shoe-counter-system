const router = require('express').Router();
const {
  getCurrentDay,
  openDay,
  closeDay,
  getRemainingBags,
  resolveRemaining,
} = require('../controllers/dayController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

router.get('/current', requireAuth, getCurrentDay);
router.post('/open', requireAuth, requireRole(ROLES.ADMIN), openDay);
router.post('/close', requireAuth, requireRole(ROLES.ADMIN), closeDay);
router.get('/:dayId/remaining', requireAuth, requireRole(ROLES.ADMIN), getRemainingBags);
router.post('/resolve-remaining', requireAuth, requireRole(ROLES.ADMIN), resolveRemaining);

module.exports = router;
