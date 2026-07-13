const fs = require('fs');
const os = require('os');
const path = require('path');
const winston = require('winston');
const env = require('../config/env');

const logger = winston.createLogger({
  level: env.nodeEnv === 'production' ? 'info' : 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'temple-footwear-api' },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
    }),
  ],
});

// Common serverless platforms deploy the app to a read-only mount and only
// allow writes to a temp directory (AWS Lambda / Vercel Functions: /var/task
// is read-only, only /tmp is writable and wiped between cold starts). On
// these platforms, stdout is already captured centrally (CloudWatch, Vercel's
// function logs, etc.) so a local log file adds nothing and just risks the
// exact crash-on-every-log-line failure seen before. Default file logging OFF
// there; LOG_TO_FILE=true forces it back on if you specifically want it.
const isKnownServerlessPlatform = Boolean(
  process.env.AWS_LAMBDA_FUNCTION_NAME || // AWS Lambda (and anything built on it, incl. Vercel Functions)
    process.env.VERCEL ||
    process.env.NETLIFY ||
    process.env.FUNCTIONS_WORKER_RUNTIME || // Azure Functions
    process.env.K_SERVICE // Google Cloud Run / Cloud Functions
);

const fileLoggingRequested =
  env.nodeEnv !== 'test' &&
  (process.env.LOG_TO_FILE === 'true' || (process.env.LOG_TO_FILE !== 'false' && !isKnownServerlessPlatform));

if (fileLoggingRequested) {
  // Never assume the directory the app was deployed to is writable. Even
  // outside serverless platforms, containers hardened with a read-only root
  // filesystem are common. os.tmpdir() resolves to a writable location on
  // every platform this app is likely to run on (Lambda/Vercel: /tmp, a
  // plain Docker container or VM: /tmp) — use that instead of a path next
  // to the source code.
  const logsDir = path.join(os.tmpdir(), 'temple-footwear-logs');
  let logsDirReady = false;
  try {
    fs.mkdirSync(logsDir, { recursive: true });
    fs.accessSync(logsDir, fs.constants.W_OK);
    logsDirReady = true;
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(
      `Could not create/write to log directory at ${logsDir}: ${err.message}. ` +
        'Falling back to console-only logging. Set LOG_TO_FILE=false to silence this check.'
    );
  }

  if (logsDirReady) {
    // winston's File transport does its own internal directory check at
    // construction time, independent of the mkdirSync above — wrap this too
    // so a race or platform quirk can't still crash startup after we've
    // already verified writability ourselves.
    try {
      logger.add(new winston.transports.File({ filename: path.join(logsDir, 'error.log'), level: 'error' }));
      logger.add(new winston.transports.File({ filename: path.join(logsDir, 'combined.log') }));
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error(`Failed to attach file log transport: ${err.message}. Continuing with console-only logging.`);
    }
  }
} else if (isKnownServerlessPlatform && process.env.LOG_TO_FILE !== 'true') {
  logger.info('Detected a serverless platform — logging to console only (set LOG_TO_FILE=true to override).');
}

module.exports = logger;
