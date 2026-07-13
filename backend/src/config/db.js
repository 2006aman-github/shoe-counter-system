const mongoose = require('mongoose');
const env = require('./env');
const logger = require('../utils/logger');

async function connectDB() {
  mongoose.set('strictQuery', true);

  const connect = async () => {
    try {
      await mongoose.connect(env.mongoUri, { maxPoolSize: 50 });
      logger.info('MongoDB connected');
    } catch (err) {
      logger.error(`MongoDB connection error: ${err.message}`);
      setTimeout(connect, 5000);
    }
  };

  await connect();

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB disconnected. Attempting to reconnect...');
  });
  mongoose.connection.on('reconnected', () => {
    logger.info('MongoDB reconnected');
  });
}

module.exports = connectDB;
