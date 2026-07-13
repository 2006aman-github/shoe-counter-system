const router = require('express').Router();
const { listUsers, createUser, updateUser } = require('../controllers/userController');
const { requireAuth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { createUserSchema } = require('../validation/authValidation');
const { ROLES } = require('../constants');

router.get('/', requireAuth, requireRole(ROLES.ADMIN), listUsers);
router.post('/', requireAuth, requireRole(ROLES.ADMIN), validate(createUserSchema), createUser);
router.patch('/:id', requireAuth, requireRole(ROLES.ADMIN), updateUser);

module.exports = router;
