const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const ActiveClaim = require('../models/ActiveClaim');

// Flexible search for admins across the ActiveClaims collection.
// All filters are optional and combined with AND semantics.
const searchClaims = asyncHandler(async (req, res) => {
  const { bagNumber, counter, staff, status, dayCode, from, to, page = 1, limit = 25 } = req.query;

  const filter = {};
  if (bagNumber) filter.bagNumber = new RegExp(bagNumber.trim(), 'i');
  if (status) filter.status = status;
  if (dayCode) filter.dayCode = dayCode;
  if (counter) filter.$or = [{ depositedAtCounter: counter }, { claimedAtCounter: counter }];
  if (staff) filter.$or = [...(filter.$or || []), { depositedBy: staff }, { claimedBy: staff }];
  if (from || to) {
    filter.depositedAt = {};
    if (from) filter.depositedAt.$gte = new Date(from);
    if (to) filter.depositedAt.$lte = new Date(to);
  }

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 25, 1), 100);

  const [results, total] = await Promise.all([
    ActiveClaim.find(filter)
      .populate('depositedBy', 'displayName username')
      .populate('claimedBy', 'displayName username')
      .populate('depositedAtCounter', 'name counterId')
      .populate('claimedAtCounter', 'name counterId')
      .sort({ depositedAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    ActiveClaim.countDocuments(filter),
  ]);

  new ApiResponse(res, 200, 'Search results.', {
    results,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

module.exports = { searchClaims };
