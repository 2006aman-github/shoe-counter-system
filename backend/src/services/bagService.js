const mongoose = require("mongoose");
const QRCode = require("qrcode");
const Bag = require("../models/Bag");
const ActiveClaim = require("../models/ActiveClaim");
const ApiError = require("../utils/ApiError");
const env = require("../config/env");
const tokenService = require("./tokenService");
const dayService = require("./dayService");
const { BAG_STATUS, CLAIM_STATUS, CLAIM_METHOD } = require("../constants");

/**
 * Runs `fn` inside a MongoDB transaction when the connection supports it
 * (replica set / mongos). Falls back to running without a session for
 * single-node dev setups so the app still works locally without
 * replica-set configuration, while production (which must run a replica
 * set for this exact reason) gets full atomicity.
 */
async function withTransaction(fn) {
  const session = await mongoose.startSession();
  try {
    let result;
    try {
      await session.withTransaction(async () => {
        result = await fn(session);
      });
    } catch (err) {
      if (err.message && err.message.includes("Transaction numbers are only allowed")) {
        // Standalone Mongo without replica set (local dev) — retry without a session.
        session.endSession();
        return fn(null);
      }
      throw err;
    }
    return result;
  } finally {
    session.endSession();
  }
}

/**
 * DEPOSIT
 * Atomically: verify day is open, verify bag exists & not active, create the
 * ActiveClaim, flip the bag to ACTIVE. Generates a fresh unpredictable
 * token/slip code and stores only their hashes.
 */
async function depositBag({ bagNumber, claimMethod, staffUser, counterId }) {
  const day = await dayService.requireOpenDay();

  return withTransaction(async (session) => {
    const opts = session ? { session } : {};

    let bag = await Bag.findOne({ bagNumber }).setOptions(opts);
    if (!bag) {
      // Bags are provisioned ahead of time by an admin, but we allow
      // first-touch creation so onboarding a new physical bag is painless.
      const created = await Bag.create([{ bagNumber, status: BAG_STATUS.AVAILABLE }], opts);
      bag = created[0];
    }

    if (bag.status === BAG_STATUS.ACTIVE) {
      throw ApiError.conflict(`Bag ${bagNumber} is already checked out. Please choose a different bag.`, "BAG_ALREADY_ACTIVE");
    }

    let token = null;
    let tokenHash = null;
    let slipCode = null;
    let slipCodeHash = null;

    if (claimMethod === CLAIM_METHOD.DIGITAL || claimMethod === CLAIM_METHOD.BOTH) {
      token = tokenService.generateToken();
      tokenHash = tokenService.hash(token);
    }
    if (claimMethod === CLAIM_METHOD.PAPER || claimMethod === CLAIM_METHOD.BOTH) {
      slipCode = tokenService.generateSlipCode();
      slipCodeHash = tokenService.hash(slipCode);
    }

    const claimDocs = await ActiveClaim.create(
      [
        {
          bag: bag._id,
          bagNumber: bag.bagNumber,
          day: day._id,
          dayCode: day.dayCode,
          claimMethod,
          tokenHash,
          slipCodeHash,
          status: CLAIM_STATUS.ACTIVE,
          depositedBy: staffUser._id,
          depositedAtCounter: counterId,
          depositedAt: new Date(),
        },
      ],
      opts,
    );
    const claim = claimDocs[0];

    bag.status = BAG_STATUS.ACTIVE;
    bag.currentClaim = claim._id;
    await bag.save(opts);

    let qrDataUrl = null;
    if (token) {
      const qrUrl = `${env.publicDomain}/c/${token}`;
      qrDataUrl = await QRCode.toDataURL(qrUrl, { errorCorrectionLevel: "M", margin: 2, width: 320 });
    }

    return { claim, bag, token, slipCode, qrDataUrl };
  });
}

/**
 * VERIFY (read-only) — used by the scan screen before claim confirmation,
 * and by the public /c/:token landing page. Never reveals the bag number
 * unless the credential is valid so a guessed/expired token leaks nothing.
 */
async function verifyByToken(token) {
  const day = await dayService.getOpenDay();
  if (!day) {
    throw ApiError.conflict("No day is currently open.", "DAY_NOT_OPEN");
  }

  const tokenHash = tokenService.hash(token);
  const claim = await ActiveClaim.findOne({ tokenHash, status: CLAIM_STATUS.ACTIVE }).populate("bag");

  if (!claim) {
    throw ApiError.notFound("This QR code is invalid, expired, or already used.", "INVALID_TOKEN");
  }
  if (String(claim.day) !== String(day._id)) {
    throw ApiError.conflict("This QR code is from a previous day and is no longer valid.", "EXPIRED_DAY");
  }
  return claim;
}

async function verifyBySlipCode(slipCode) {
  const day = await dayService.getOpenDay();
  if (!day) {
    throw ApiError.conflict("No day is currently open.", "DAY_NOT_OPEN");
  }

  const slipCodeHash = tokenService.hash(slipCode);
  const claim = await ActiveClaim.findOne({ slipCodeHash, status: CLAIM_STATUS.ACTIVE }).populate("bag");

  if (!claim) {
    throw ApiError.notFound("This slip code is invalid, expired, or already used.", "INVALID_SLIP");
  }
  if (String(claim.day) !== String(day._id)) {
    throw ApiError.conflict("This slip is from a previous day and is no longer valid.", "EXPIRED_DAY");
  }
  return claim;
}

/**
 * COMPLETE CLAIM
 *
 * SECURITY NOTE: this function is intentionally NOT keyed by claimId.
 * claimId (the ActiveClaim's Mongo _id) is a display/audit label only —
 * it is shown to visitors on the claim page and printed on saved
 * images/PDFs, so it must never be sufficient on its own to complete a
 * claim. Completion is authorized purely by re-presenting the same
 * secret the visitor was given (the QR token or the paper slip code),
 * hashed and matched here exactly the same way verifyByToken /
 * verifyBySlipCode do it. A prior successful "verify" call is not
 * trusted either — every completion re-derives and re-checks the hash
 * itself, so there is no window between "verified" and "completed"
 * where a bare ID would be enough.
 *
 * The status flip and the hash match happen in one findOneAndUpdate,
 * which is atomically applied by MongoDB to a single document — this
 * closes the double-claim race by construction, without needing the
 * separate optimistic-lock read-then-write used previously.
 */
async function completeClaimByCredential({ token, slipCode, staffUser, counterId, claimedVia }) {
  if (!token && !slipCode) {
    throw ApiError.badRequest("A claim credential is required.", "CREDENTIAL_REQUIRED");
  }

  const day = await dayService.requireOpenDay();

  const credentialFilter = token ? { tokenHash: tokenService.hash(token) } : { slipCodeHash: tokenService.hash(slipCode) };

  return withTransaction(async (session) => {
    const opts = session ? { session } : {};

    const updated = await ActiveClaim.findOneAndUpdate(
      { ...credentialFilter, status: CLAIM_STATUS.ACTIVE, day: day._id },
      {
        $set: {
          status: CLAIM_STATUS.CLAIMED,
          claimedBy: staffUser._id,
          claimedAtCounter: counterId,
          claimedAt: new Date(),
          claimedVia,
        },
        $inc: { version: 1 },
      },
      { new: true, ...opts },
    ).populate("bag");

    if (!updated) {
      // Covers: wrong/guessed credential, already claimed, or from a
      // previous day — deliberately one generic message so none of
      // those cases can be distinguished by an attacker probing.
      throw ApiError.conflict("This item is invalid, expired, or has already been claimed.", "INVALID_OR_ALREADY_CLAIMED");
    }

    await Bag.updateOne({ _id: updated.bag._id }, { $set: { status: BAG_STATUS.AVAILABLE, currentClaim: null } }, opts);

    return updated;
  });
}

async function getActiveBags(dayId) {
  return ActiveClaim.find({ day: dayId, status: CLAIM_STATUS.ACTIVE })
    .populate("bag", "bagNumber")
    .populate("depositedBy", "displayName username")
    .populate("depositedAtCounter", "name counterId")
    .sort({ depositedAt: -1 });
}

module.exports = {
  depositBag,
  verifyByToken,
  verifyBySlipCode,
  completeClaimByCredential,
  getActiveBags,
  withTransaction,
};
