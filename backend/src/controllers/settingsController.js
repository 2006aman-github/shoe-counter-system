const asyncHandler = require('../middleware/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const Settings = require('../models/Settings');
const auditService = require('../services/auditService');
const { AUDIT_ACTIONS } = require('../constants');

const getSettings = asyncHandler(async (req, res) => {
  const settings = await Settings.findOneAndUpdate({ key: 'global' }, {}, { upsert: true, new: true });
  new ApiResponse(res, 200, 'Settings.', { settings });
});

const updateSettings = asyncHandler(async (req, res) => {
  const { templeName, qrTokenTtlHours, allowManualOnlyDeposits, maintenanceMode } = req.body;

  const update = {};
  if (templeName !== undefined) update.templeName = templeName;
  if (qrTokenTtlHours !== undefined) update.qrTokenTtlHours = qrTokenTtlHours;
  if (allowManualOnlyDeposits !== undefined) update.allowManualOnlyDeposits = allowManualOnlyDeposits;
  if (maintenanceMode !== undefined) update.maintenanceMode = maintenanceMode;

  const settings = await Settings.findOneAndUpdate({ key: 'global' }, update, { upsert: true, new: true });

  await auditService.record({
    action: AUDIT_ACTIONS.SETTINGS_UPDATE,
    user: req.user._id,
    username: req.user.username,
    ...auditService.requestContext(req),
    metadata: update,
  });

  new ApiResponse(res, 200, 'Settings updated.', { settings });
});

module.exports = { getSettings, updateSettings };
