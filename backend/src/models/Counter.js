const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema(
  {
    counterId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    location: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Counter', counterSchema);
