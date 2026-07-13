const mongoose = require('mongoose');
const { BAG_STATUS } = require('../constants');

/**
 * A physical bag/token in the cloakroom. Its status is the source of truth
 * for "is this bag currently in use". Exactly one ActiveClaim may reference
 * a bag while it is ACTIVE.
 */
const bagSchema = new mongoose.Schema(
  {
    bagNumber: { type: String, required: true, unique: true, trim: true, index: true },
    status: { type: String, enum: Object.values(BAG_STATUS), default: BAG_STATUS.AVAILABLE, index: true },
    currentClaim: { type: mongoose.Schema.Types.ObjectId, ref: 'ActiveClaim', default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Bag', bagSchema);
