/**
 * Seed script — creates an initial admin account, a default counter, and
 * global settings so the app is usable immediately after install.
 * Run with: npm run seed
 */
require('dotenv').config();
const mongoose = require('mongoose');
const env = require('../src/config/env');
const User = require('../src/models/User');
const Counter = require('../src/models/Counter');
const Settings = require('../src/models/Settings');
const { ROLES } = require('../src/constants');

async function seed() {
  await mongoose.connect(env.mongoUri);
  console.log('Connected to MongoDB for seeding...');

  const counter = await Counter.findOneAndUpdate(
    { counterId: 'C1' },
    { counterId: 'C1', name: 'Main Counter', location: 'Main Entrance', isActive: true },
    { upsert: true, new: true }
  );
  console.log(`Counter ready: ${counter.counterId} - ${counter.name}`);

  const adminUsername = (process.env.SEED_ADMIN_USERNAME || 'admin').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!';

  const existingAdmin = await User.findOne({ username: adminUsername });
  if (!existingAdmin) {
    const passwordHash = await User.hashPassword(adminPassword);
    await User.create({
      username: adminUsername,
      displayName: 'Administrator',
      passwordHash,
      role: ROLES.ADMIN,
      assignedCounter: counter._id,
      isActive: true,
    });
    console.log(`Admin account created: ${adminUsername} / ${adminPassword}`);
    console.log('IMPORTANT: change this password after first login.');
  } else {
    console.log(`Admin account "${adminUsername}" already exists, skipping.`);
  }

  await Settings.findOneAndUpdate(
    { key: 'global' },
    { key: 'global', templeName: 'Temple Footwear Counter' },
    { upsert: true }
  );
  console.log('Global settings ready.');

  await mongoose.disconnect();
  console.log('Seeding complete.');
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
