const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const bagService = require('../services/bagService');
const auditService = require('../services/auditService');
const { AUDIT_ACTIONS } = require('../constants');

const createDeposit = asyncHandler(async (req, res) => {
  const { bagNumber, claimMethod } = req.body;

  if (!req.user.assignedCounter) {
    throw ApiError.badRequest(
      'Your account has no counter assigned. Ask an admin to assign one before recording deposits.',
      'NO_COUNTER_ASSIGNED'
    );
  }

  const { claim, token, slipCode, qrDataUrl } = await bagService.depositBag({
    bagNumber,
    claimMethod,
    staffUser: req.user,
    counterId: req.user.assignedCounter,
  });

  await auditService.record({
    action: AUDIT_ACTIONS.DEPOSIT,
    user: req.user._id,
    username: req.user.username,
    counter: req.user.assignedCounter,
    day: claim.day,
    dayCode: claim.dayCode,
    bagNumber: claim.bagNumber,
    claim: claim._id,
    ...auditService.requestContext(req),
    metadata: { claimMethod },
  });

  new ApiResponse(res, 201, 'Deposit recorded.', {
    claimId: claim._id,
    bagNumber: claim.bagNumber,
    claimMethod: claim.claimMethod,
    qrDataUrl,
    slipCode, // shown once to staff to write on the physical slip; never stored raw
  });
});

module.exports = { createDeposit };
