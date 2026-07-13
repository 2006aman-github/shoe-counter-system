const crypto = require('crypto');

/**
 * Handles generation of unguessable credentials for QR tokens and paper
 * slip codes, and their one-way hashing for storage.
 *
 * Design rule (per spec): never store bag numbers, timestamps, UUIDs, or
 * sequential IDs as the credential. Only a 256-bit CSPRNG value, and only
 * its SHA-256 hash is ever persisted.
 */

// 256-bit random token, URL-safe base64 for compact QR payloads.
function generateToken() {
  return crypto.randomBytes(32).toString('base64url');
}

// Short human-writable code for paper slips (staff copy this by hand onto
// a slip). Still generated from a CSPRNG, just shorter and easier to
// transcribe — grouped like XXXX-XXXX for legibility.
function generateSlipCode() {
  const bytes = crypto.randomBytes(6); // 48 bits, plenty for a same-day secret
  const raw = bytes.toString('hex').toUpperCase();
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

module.exports = { generateToken, generateSlipCode, hash };
