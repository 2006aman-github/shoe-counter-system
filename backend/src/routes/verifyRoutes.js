const router = require('express').Router();
const { verifyToken, verifySlip } = require('../controllers/verifyController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { verifyTokenSchema, verifySlipSchema } = require('../validation/claimValidation');

router.post('/token', requireAuth, validate(verifyTokenSchema), verifyToken);
router.post('/slip', requireAuth, validate(verifySlipSchema), verifySlip);

module.exports = router;
