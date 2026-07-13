const app = require('./src/app');
const connectDB = require('./src/config/db');
const env = require('./src/config/env');
const logger = require('./src/utils/logger');

async function start() {
  await connectDB();

  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info(`Temple footwear API listening on port ${env.port} [${env.nodeEnv}]`);
  });

  const shutdown = (signal) => {
    logger.info(`${signal} received. Shutting down gracefully...`);
    server.close(() => {
      logger.info('HTTP server closed.');
      process.exit(0);
    });
    // Force-exit if shutdown hangs (e.g. a stuck connection)
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));

  process.on('unhandledRejection', (reason) => {
    logger.error(`Unhandled rejection: ${reason}`);
  });
  process.on('uncaughtException', (err) => {
    logger.error(`Uncaught exception: ${err.message}`, { stack: err.stack });
    // Give logger a moment to flush, then exit — a process manager
    // (pm2/systemd/Docker) should restart us into a clean state.
    setTimeout(() => process.exit(1), 500);
  });
}

start();
