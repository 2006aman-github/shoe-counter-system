const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const dayService = require('../services/dayService');
const bagService = require('../services/bagService');
const ActiveClaim = require('../models/ActiveClaim');
const Counter = require('../models/Counter');
const User = require('../models/User');
const { CLAIM_STATUS } = require('../constants');

// Compact dashboard for staff: just what's needed to work the counter.
const staffDashboard = asyncHandler(async (req, res) => {
  const day = await dayService.getOpenDay();
  const activeBags = day ? await bagService.getActiveBags(day._id) : [];
  new ApiResponse(res, 200, 'Staff dashboard.', {
    day,
    activeBagCount: activeBags.length,
    recentActiveBags: activeBags.slice(0, 20),
  });
});

// Fuller picture for admins.
const adminDashboard = asyncHandler(async (req, res) => {
  const day = await dayService.getOpenDay();

  const [totalDeposits, totalClaims, remainingActive, countersOnline, staffOnline] = await Promise.all([
    day ? ActiveClaim.countDocuments({ day: day._id }) : 0,
    day ? ActiveClaim.countDocuments({ day: day._id, status: CLAIM_STATUS.CLAIMED }) : 0,
    day ? ActiveClaim.countDocuments({ day: day._id, status: CLAIM_STATUS.ACTIVE }) : 0,
    Counter.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: true, lastLoginAt: { $gte: new Date(Date.now() - 12 * 60 * 60 * 1000) } }),
  ]);

  new ApiResponse(res, 200, 'Admin dashboard.', {
    day,
    todaysDeposits: totalDeposits,
    todaysClaims: totalClaims,
    remainingActive,
    countersOnline,
    staffRecentlyActive: staffOnline,
  });
});

module.exports = { staffDashboard, adminDashboard };
