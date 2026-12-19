const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MOBILE_RE } = require('../utils/constants');

// One collection for customers AND admins; the "role" field decides which.
const userSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true, minlength: [2, 'Name must be at least 2 characters'], maxlength: 60 },
  email: { type: String, required: [true, 'Email is required'], unique: true, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email address'] },
  mobile: { type: String, required: [true, 'Mobile number is required'], match: [MOBILE_RE, 'Enter a valid 10-digit Indian mobile number'] },
  password: { type: String, required: true, select: false },   // always stored as a bcrypt hash
  role: { type: String, enum: ['customer', 'admin'], default: 'customer', index: true },
  isActive: { type: Boolean, default: true },
  termsAcceptedAt: Date,
  lastLoginAt: Date,
  resetTokenHash: { type: String, select: false },
  resetTokenExpires: { type: Date, select: false }
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});
userSchema.methods.matchPassword = function (plain) { return bcrypt.compare(plain, this.password); };
userSchema.methods.toPublic = function () {
  return { id: this._id, name: this.name, email: this.email, mobile: this.mobile, role: this.role, isActive: this.isActive, createdAt: this.createdAt, lastLoginAt: this.lastLoginAt };
};
module.exports = mongoose.model('User', userSchema);
