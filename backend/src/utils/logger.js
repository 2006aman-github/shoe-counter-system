const fs = require("fs");
const path = require("path");
const winston = require("winston");
const env = require("../config/env");

const logger = winston.createLogger({
  level: env.nodeEnv === "production" ? "info" : "debug",
  format: winston.format.combine(winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json()),
  defaultMeta: { service: "temple-footwear-api" },
  transports: [
    new winston.transports.Console({
      format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
    }),
  ],
});

// File transports are added outside test/CI to avoid needing a logs/ dir everywhere.
// Winston's File transport opens a file handle inside the given directory but
// never creates the directory itself — on a fresh production deploy (no repo
// history, no manually-created folders) that throws ENOENT on first log line.
// Resolve to an absolute path relative to this file and create it up front.
if (env.nodeEnv !== "test") {
  const logsDir = path.resolve(__dirname, "../../logs");
  try {
    fs.mkdirSync(logsDir, { recursive: true });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error(`Could not create log directory at ${logsDir}: ${err.message}`);
  }

  logger.add(new winston.transports.File({ filename: path.join(logsDir, "error.log"), level: "error" }));
  logger.add(new winston.transports.File({ filename: path.join(logsDir, "combined.log") }));
}

module.exports = logger;
