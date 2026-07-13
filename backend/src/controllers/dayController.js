const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const dayService = require('../services/dayService');
const auditService = require('../services/auditService');
const ActiveClaim = require('../models/ActiveClaim');
const Bag = require('../models/Bag');
const { AUDIT_ACTIONS, CLAIM_STATUS, BAG_STATUS } = require('../constants');

const getCurrentDay = asyncHandler(async (req, res) => {
  const day = await dayService.getOpenDay();
  new ApiResponse(res, 200, 'Current day status.', { day });
});

const openDay = asyncHandler(async (req, res) => {
  const day = await dayService.openDay(req.user._id);
  await auditService.record({
    action: AUDIT_ACTIONS.DAY_OPEN,
    user: req.user._id,
    username: req.user.username,
    day: day._id,
    dayCode: day.dayCode,
    ...auditService.requestContext(req),
  });
  new ApiResponse(res, 201, `Day ${day.dayCode} opened.`, { day });
});

const closeDay = asyncHandler(async (req, res) => {
  const day = await dayService.closeDay(req.user._id);
  await auditService.record({
    action: AUDIT_ACTIONS.DAY_CLOSE,
    user: req.user._id,
    username: req.user.username,
    day: day._id,
    dayCode: day.dayCode,
    ...auditService.requestContext(req),
    metadata: day.stats,
  });
  new ApiResponse(res, 200, `Day ${day.dayCode} closed.`, { day });
});

const getRemainingBags = asyncHandler(async (req, res) => {
  const { dayId } = req.params;
  const remaining = await dayService.getRemainingActiveBags(dayId);
  new ApiResponse(res, 200, 'Remaining active bags.', { remaining });
});

// Admin resolves leftover ACTIVE claims after physically verifying the room.
// Never automatic — requires explicit confirmation per record (or bulk with
// an explicit "confirm" flag), and always preserves the audit trail.
const resolveRemaining = asyncHandler(async (req, res) => {
  const { claimIds, action, reason } = req.body; // action: 'ARCHIVE' | 'DELETE'
  if (!Array.isArray(claimIds) || claimIds.length === 0) {
    throw ApiError.badRequest('Select at least one bag to resolve.', 'NO_CLAIMS_SELECTED');
  }
  if (!['ARCHIVE', 'DELETE'].includes(action)) {
    throw ApiError.badRequest('Action must be ARCHIVE or DELETE.', 'INVALID_ACTION');
  }

  const claims = await ActiveClaim.find({ _id: { $in: claimIds }, status: CLAIM_STATUS.ACTIVE });

  const newStatus = action === 'ARCHIVE' ? CLAIM_STATUS.ARCHIVED : CLAIM_STATUS.DELETED;

  for (const claim of claims) {
    claim.status = newStatus;
    claim.archivedBy = req.user._id;
    claim.archivedAt = new Date();
    claim.archiveReason = reason || null;
    await claim.save();

    await Bag.updateOne({ _id: claim.bag }, { $set: { status: BAG_STATUS.AVAILABLE, currentClaim: null } });

    await auditService.record({
      action: action === 'ARCHIVE' ? AUDIT_ACTIONS.ADMIN_ARCHIVE : AUDIT_ACTIONS.ADMIN_DELETE,
      user: req.user._id,
      username: req.user.username,
      day: claim.day,
      dayCode: claim.dayCode,
      bagNumber: claim.bagNumber,
      claim: claim._id,
      ...auditService.requestContext(req),
      message: reason || null,
    });
  }

  new ApiResponse(res, 200, `${claims.length} record(s) resolved.`, { resolved: claims.length });
});

module.exports = { getCurrentDay, openDay, closeDay, getRemainingBags, resolveRemaining };
