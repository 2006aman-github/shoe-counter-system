const mongoose = require('mongoose');

// Single-document collection holding site-wide configuration.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    templeName: { type: String, default: 'Temple' },
    qrTokenTtlHours: { type: Number, default: 18 },
    allowManualOnlyDeposits: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Settings', settingsSchema);
