const mongoose = require('mongoose');
const { AUDIT_ACTIONS } = require('../constants');

/**
 * Append-only audit trail. Nothing should ever update or delete a document
 * in this collection — enforce that at the DB user / ops level in production.
 */
const auditLogSchema = new mongoose.Schema(
  {
    action: { type: String, enum: Object.values(AUDIT_ACTIONS), required: true, index: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    username: { type: String, default: null },
    counter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter', default: null, index: true },
    day: { type: mongoose.Schema.Types.ObjectId, ref: 'Day', default: null, index: true },
    dayCode: { type: String, default: null },
    bagNumber: { type: String, default: null, index: true },
    claim: { type: mongoose.Schema.Types.ObjectId, ref: 'ActiveClaim', default: null },
    ip: { type: String, default: null },
    userAgent: { type: String, default: null },
    message: { type: String, default: null },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });

module.exports = mongoose.model('AuditLog', auditLogSchema);
