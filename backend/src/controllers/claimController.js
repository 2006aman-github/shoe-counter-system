const asyncHandler = require("../middleware/asyncHandler");
const ApiResponse = require("../utils/ApiResponse");
const ApiError = require("../utils/ApiError");
const bagService = require("../services/bagService");
const auditService = require("../services/auditService");
const { AUDIT_ACTIONS } = require("../constants");

const completeClaim = asyncHandler(async (req, res) => {
  const { token, slipCode } = req.body;

  if (!token && !slipCode) {
    throw ApiError.badRequest("A QR token or slip code is required to complete a claim.", "CREDENTIAL_REQUIRED");
  }
  if (token && slipCode) {
    throw ApiError.badRequest("Provide either a QR token or a slip code, not both.", "AMBIGUOUS_CREDENTIAL");
  }

  if (!req.user.assignedCounter) {
    throw ApiError.badRequest("Your account has no counter assigned. Ask an admin to assign one before completing claims.", "NO_COUNTER_ASSIGNED");
  }

  const claimedVia = token ? "DIGITAL" : "PAPER";

  // completeClaimByCredential re-hashes and re-matches token/slipCode itself —
  // it never trusts a bare ID, so there is no separate "verify, then trust
  // the ID" step for this write to fall through on.
  const claim = await bagService.completeClaimByCredential({
    token,
    slipCode,
    staffUser: req.user,
    counterId: req.user.assignedCounter,
    claimedVia,
  });

  await auditService.record({
    action: AUDIT_ACTIONS.CLAIM,
    user: req.user._id,
    username: req.user.username,
    counter: req.user.assignedCounter,
    day: claim.day,
    dayCode: claim.dayCode,
    bagNumber: claim.bagNumber,
    claim: claim._id,
    ...auditService.requestContext(req),
  });

  new ApiResponse(res, 200, "Claim completed. The bag is now available again.", {
    bagNumber: claim.bagNumber,
    claimedAt: claim.claimedAt,
  });
});

module.exports = { completeClaim };
