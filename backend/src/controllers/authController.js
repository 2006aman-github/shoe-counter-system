const jwt = require("jsonwebtoken");
const asyncHandler = require("../middleware/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");
const env = require("../config/env");
const auditService = require("../services/auditService");
const { AUDIT_ACTIONS } = require("../constants");

function signAccessToken(user) {
  return jwt.sign({ sub: user._id.toString(), role: user.role, tv: user.tokenVersion }, env.jwt.accessSecret, {
    expiresIn: env.jwt.accessExpiresIn,
  });
}
function signRefreshToken(user) {
  return jwt.sign({ sub: user._id.toString(), tv: user.tokenVersion }, env.jwt.refreshSecret, {
    expiresIn: env.jwt.refreshExpiresIn,
  });
}

function cookieOptions(maxAgeMs) {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: "lax",
    maxAge: maxAgeMs,
    path: "/",
  };
}

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username: username.toLowerCase() }).select("+passwordHash");
  console.log(user);

  const ctx = auditService.requestContext(req);

  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    await auditService.record({
      action: AUDIT_ACTIONS.LOGIN_FAILED,
      username,
      ...ctx,
      message: "Invalid credentials or inactive account",
    });
    throw ApiError.unauthorized("Incorrect username or password.", "INVALID_CREDENTIALS");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);

  res.cookie("accessToken", accessToken, cookieOptions(15 * 60 * 1000));
  res.cookie("refreshToken", refreshToken, cookieOptions(7 * 24 * 60 * 60 * 1000));

  await auditService.record({
    action: AUDIT_ACTIONS.LOGIN,
    user: user._id,
    username: user.username,
    counter: user.assignedCounter,
    ...ctx,
  });

  new ApiResponse(res, 200, "Logged in successfully.", {
    user: user.toSafeObject(),
    accessToken,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken || req.body?.refreshToken;
  if (!token) throw ApiError.unauthorized("Please log in again.", "NO_REFRESH_TOKEN");

  let payload;
  try {
    payload = jwt.verify(token, env.jwt.refreshSecret);
  } catch {
    throw ApiError.unauthorized("Your session has expired. Please log in again.", "REFRESH_INVALID");
  }

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive || user.tokenVersion !== payload.tv) {
    throw ApiError.unauthorized("Your session is no longer valid. Please log in again.", "REFRESH_REVOKED");
  }

  const accessToken = signAccessToken(user);
  res.cookie("accessToken", accessToken, cookieOptions(15 * 60 * 1000));
  new ApiResponse(res, 200, "Session refreshed.", { accessToken });
});

const logout = asyncHandler(async (req, res) => {
  res.clearCookie("accessToken", { path: "/" });
  res.clearCookie("refreshToken", { path: "/" });

  if (req.user) {
    await auditService.record({
      action: AUDIT_ACTIONS.LOGOUT,
      user: req.user._id,
      username: req.user.username,
      ...auditService.requestContext(req),
    });
  }
  new ApiResponse(res, 200, "Logged out.");
});

// "Logout everywhere" — bump tokenVersion so all outstanding access/refresh
// tokens (including ones on other devices) stop validating immediately.
const logoutEverywhere = asyncHandler(async (req, res) => {
  req.user.tokenVersion += 1;
  await req.user.save();
  res.clearCookie("accessToken", { path: "/" });
  res.clearCookie("refreshToken", { path: "/" });

  await auditService.record({
    action: AUDIT_ACTIONS.LOGOUT_ALL,
    user: req.user._id,
    username: req.user.username,
    ...auditService.requestContext(req),
  });

  new ApiResponse(res, 200, "Logged out on all devices.");
});

const me = asyncHandler(async (req, res) => {
  new ApiResponse(res, 200, "Current user.", { user: req.user.toSafeObject() });
});

module.exports = { login, refresh, logout, logoutEverywhere, me };
