const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const bagService = require('../services/bagService');
const Settings = require('../models/Settings');

/**
 * Public, unauthenticated claim page data. This is what a visitor sees when
 * they scan their QR (or open the /c/:token link directly). Read-only —
 * never mutates claim/bag state. Reuses bagService.verifyByToken, which
 * already enforces "must be ACTIVE" and "must belong to today's open Day",
 * so an expired or already-claimed credential naturally produces a
 * human-friendly error instead of leaking claim details.
 */
const getClaimByToken = asyncHandler(async (req, res) => {
  const { token } = req.params;
  if (!token || typeof token !== 'string' || token.length < 10) {
    throw ApiError.badRequest('This claim link looks invalid.', 'INVALID_TOKEN');
  }

  const claim = await bagService.verifyByToken(token);

  const settings = await Settings.findOneAndUpdate({ key: 'global' }, {}, { upsert: true, new: true });

  new ApiResponse(res, 200, 'Claim details.', {
    templeName: settings.templeName,
    bagNumber: claim.bagNumber,
    claimId: claim._id,
    date: claim.depositedAt,
    dayCode: claim.dayCode,
  });
});

module.exports = { getClaimByToken };
