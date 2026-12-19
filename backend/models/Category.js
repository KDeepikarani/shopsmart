const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: [true, 'Category name is required'], unique: true, trim: true, maxlength: 50 },
  slug: { type: String, required: true, unique: true, index: true },
  icon: { type: String, default: 'bi-tag' },          // a Bootstrap Icons class
  description: { type: String, default: '', maxlength: 200 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Category', schema);
