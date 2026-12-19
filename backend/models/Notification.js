const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  type: { type: String, enum: ['order', 'payment', 'system', 'newsletter'], default: 'system' },
  title: String, message: String,
  email: { type: String, lowercase: true },          // used by newsletter sign-ups
  isRead: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model('Notification', schema);
