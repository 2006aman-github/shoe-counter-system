const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const AuditLog = require('../models/AuditLog');

const listLogs = asyncHandler(async (req, res) => {
  const { action, user, dayCode, from, to, page = 1, limit = 50 } = req.query;

  const filter = {};
  if (action) filter.action = action;
  if (user) filter.user = user;
  if (dayCode) filter.dayCode = dayCode;
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }

  const pageNum = Math.max(parseInt(page, 10) || 1, 1);
  const limitNum = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 200);

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('user', 'displayName username')
      .populate('counter', 'name counterId')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    AuditLog.countDocuments(filter),
  ]);

  new ApiResponse(res, 200, 'Audit logs.', {
    logs,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  });
});

module.exports = { listLogs };
