const router = require('express').Router();
const { completeClaim } = require('../controllers/claimController');
const { requireAuth } = require('../middleware/auth');

router.post('/complete', requireAuth, completeClaim);

module.exports = router;
