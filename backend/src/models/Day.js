const mongoose = require('mongoose');
const { DAY_STATUS } = require('../constants');

const daySchema = new mongoose.Schema(
  {
    // Human readable + unique, e.g. 2026-07-12-01 (date + sequence in case a
    // day is reopened on the same calendar date).
    dayCode: { type: String, required: true, unique: true, index: true },
    status: { type: String, enum: Object.values(DAY_STATUS), default: DAY_STATUS.OPEN, index: true },
    openedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    openedAt: { type: Date, default: Date.now },
    closedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    closedAt: { type: Date, default: null },
    // Snapshot counts recorded at close time for historical reporting.
    stats: {
      totalDeposits: { type: Number, default: 0 },
      totalClaims: { type: Number, default: 0 },
      remainingActiveAtClose: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

// Only one OPEN day may exist at a time — enforced at the application layer
// in dayService as well as via this partial index.
daySchema.index(
  { status: 1 },
  { unique: true, partialFilterExpression: { status: DAY_STATUS.OPEN } }
);

module.exports = mongoose.model('Day', daySchema);
