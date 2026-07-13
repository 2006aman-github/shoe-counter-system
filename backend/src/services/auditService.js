const AuditLog = require('../models/AuditLog');
const logger = require('../utils/logger');

/**
 * Fire-and-forget-ish audit writer. We await the write (so failures are
 * visible) but never let an audit-log failure block the primary business
 * transaction from returning a result to the user — logging a failed
 * scan should never itself cause a 500 at the counter.
 */
async function record(entry) {
  try {
    await AuditLog.create(entry);
  } catch (err) {
    logger.error(`Failed to write audit log: ${err.message}`, { entry });
  }
}

function requestContext(req) {
  return {
    ip: req.ip,
    userAgent: req.headers['user-agent'] || null,
  };
}

module.exports = { record, requestContext };
