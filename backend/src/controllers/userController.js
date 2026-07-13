const asyncHandler = require("../middleware/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const auditService = require("../services/auditService");
const { AUDIT_ACTIONS } = require("../constants");
const { default: mongoose } = require("mongoose");

const listUsers = asyncHandler(async (req, res) => {
  const users = await User.find().populate("assignedCounter", "name counterId").sort({ createdAt: -1 });
  new ApiResponse(res, 200, "Staff accounts.", { users: users.map((u) => u.toSafeObject()) });
});

const createUser = asyncHandler(async (req, res) => {
  const { username, displayName, password, role, assignedCounter } = req.body;

  const existing = await User.findOne({ username: username.toLowerCase() });
  if (existing) {
    throw ApiError.conflict("That username is already taken.", "USERNAME_TAKEN");
  }

  const passwordHash = await User.hashPassword(password);
  const normalizedAssignedCounter = assignedCounter
    ? mongoose.Types.ObjectId.isValid(assignedCounter)
      ? new mongoose.Types.ObjectId(assignedCounter)
      : null
    : null;
  const user = await User.create({
    username: username.toLowerCase(),
    displayName,
    passwordHash,
    role,
    assignedCounter: normalizedAssignedCounter,
  });

  await auditService.record({
    action: AUDIT_ACTIONS.USER_CREATE,
    user: req.user._id,
    username: req.user.username,
    ...auditService.requestContext(req),
    message: `Created account for ${user.username}`,
  });

  new ApiResponse(res, 201, "Staff account created.", { user: user.toSafeObject() });
});

const updateUser = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { displayName, role, assignedCounter, isActive, password } = req.body;

  const user = await User.findById(id);
  if (!user) throw ApiError.notFound("That account could not be found.", "USER_NOT_FOUND");

  if (displayName !== undefined) user.displayName = displayName;
  if (role !== undefined) user.role = role;
  if (assignedCounter !== undefined) user.assignedCounter = assignedCounter || null;
  if (isActive !== undefined) {
    user.isActive = isActive;
    if (!isActive) user.tokenVersion += 1; // force logout on deactivation
  }
  if (password) {
    user.passwordHash = await User.hashPassword(password);
    user.tokenVersion += 1; // force re-login after password change
  }

  await user.save();

  await auditService.record({
    action: isActive === false ? AUDIT_ACTIONS.USER_DEACTIVATE : AUDIT_ACTIONS.USER_UPDATE,
    user: req.user._id,
    username: req.user.username,
    ...auditService.requestContext(req),
    message: `Updated account for ${user.username}`,
  });

  new ApiResponse(res, 200, "Staff account updated.", { user: user.toSafeObject() });
});

module.exports = { listUsers, createUser, updateUser };
