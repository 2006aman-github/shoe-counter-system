const mongoose = require('mongoose');
const { CLAIM_STATUS, CLAIM_METHOD } = require('../constants');

/**
 * The core transaction record for one deposit -> claim lifecycle.
 * Both the digital QR token hash and the paper slip number (if used) point
 * to this same document so redeeming either one resolves the same claim.
 */
const activeClaimSchema = new mongoose.Schema(
  {
    bag: { type: mongoose.Schema.Types.ObjectId, ref: 'Bag', required: true, index: true },
    bagNumber: { type: String, required: true, index: true }, // denormalized for fast search
    day: { type: mongoose.Schema.Types.ObjectId, ref: 'Day', required: true, index: true },
    dayCode: { type: String, required: true, index: true },

    claimMethod: { type: String, enum: Object.values(CLAIM_METHOD), required: true },

    // Digital credential — never store the raw token, only its hash.
    tokenHash: { type: String, default: null, index: true, sparse: true },

    // Paper slip credential — a short human-readable code printed/written on
    // the physical slip. Also never predictable; hashed the same way as the
    // QR token so a lost slip cannot be brute-forced from the database.
    slipCodeHash: { type: String, default: null, index: true, sparse: true },

    status: { type: String, enum: Object.values(CLAIM_STATUS), default: CLAIM_STATUS.ACTIVE, index: true },

    depositedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    depositedAtCounter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter', required: true },
    depositedAt: { type: Date, default: Date.now },

    claimedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    claimedAtCounter: { type: mongoose.Schema.Types.ObjectId, ref: 'Counter', default: null },
    claimedAt: { type: Date, default: null },
    claimedVia: { type: String, enum: [...Object.values(CLAIM_METHOD), null], default: null },

    archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    archivedAt: { type: Date, default: null },
    archiveReason: { type: String, default: null },

    // Optimistic concurrency guard in addition to transactions, belt-and-braces
    // against double-claim race conditions.
    version: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Enforce: only one ACTIVE claim may exist per bag at a time.
activeClaimSchema.index(
  { bag: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: CLAIM_STATUS.ACTIVE } }
);

module.exports = mongoose.model('ActiveClaim', activeClaimSchema);
