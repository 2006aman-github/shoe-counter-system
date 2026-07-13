const router = require('express').Router();
const { createDeposit } = require('../controllers/depositController');
const { requireAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createDepositSchema } = require('../validation/depositValidation');

router.post('/', requireAuth, validate(createDepositSchema), createDeposit);

module.exports = router;
