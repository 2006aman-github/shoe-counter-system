const router = require('express').Router();
const { searchClaims } = require('../controllers/searchController');
const { requireAuth, requireRole } = require('../middleware/auth');
const { ROLES } = require('../constants');

router.get('/', requireAuth, requireRole(ROLES.ADMIN), searchClaims);

module.exports = router;
