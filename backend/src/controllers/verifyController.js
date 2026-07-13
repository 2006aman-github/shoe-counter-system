const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const bagService = require('../services/bagService');
const auditService = require('../services/auditService');
const { AUDIT_ACTIONS } = require('../constants');

// Used by the staff scan screen (and could back a public /c/:token page)
// to look up a credential WITHOUT completing the claim, so staff can
// confirm the bag before pulling it off the shelf.
const verifyToken = asyncHandler(async (req, res) => {
  const { token } = req.body;
  try {
    const claim = await bagService.verifyByToken(token);
    new ApiResponse(res, 200, 'Valid credential.', {
      claimId: claim._id,
      bagNumber: claim.bagNumber,
      status: claim.status,
    });
  } catch (err) {
    await auditService.record({
      action: AUDIT_ACTIONS.FAILED_SCAN,
      user: req.user?._id || null,
      username: req.user?.username || null,
      counter: req.user?.assignedCounter || null,
      ...auditService.requestContext(req),
      message: err.message,
      metadata: { method: 'DIGITAL' },
    });
    throw err;
  }
});

const verifySlip = asyncHandler(async (req, res) => {
  const { slipCode } = req.body;
  try {
    const claim = await bagService.verifyBySlipCode(slipCode);
    new ApiResponse(res, 200, 'Valid credential.', {
      claimId: claim._id,
      bagNumber: claim.bagNumber,
      status: claim.status,
    });
  } catch (err) {
    await auditService.record({
      action: AUDIT_ACTIONS.FAILED_SCAN,
      user: req.user?._id || null,
      username: req.user?.username || null,
      counter: req.user?.assignedCounter || null,
      ...auditService.requestContext(req),
      message: err.message,
      metadata: { method: 'PAPER' },
    });
    throw err;
  }
});

module.exports = { verifyToken, verifySlip };
