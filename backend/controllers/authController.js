const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { setAuthCookie, clearAuthCookie } = require('../utils/token');
const { userFromCookie } = require('../middleware/auth');
const { sendMail, configured } = require('../services/email');

const roleLogin = (role) => asyncHandler(async (req, res) => {
  const { email, password, remember } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  // Same message for "no such user" and "wrong password" so attackers learn nothing.
  if (!user || user.role !== role || !(await user.matchPassword(password))) throw new ApiError(401, 'Invalid email or password.');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Please contact support.');
  user.lastLoginAt = new Date(); await user.save();
  setAuthCookie(res, user, !!remember);
  res.json({ success: true, message: 'Logged in successfully.', user: user.toPublic() });
});
exports.login = roleLogin('customer');
exports.adminLogin = roleLogin('admin');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, mobile, password } = req.body;     // role can NEVER come from the browser
  if (await User.findOne({ email: String(email).toLowerCase() })) throw new ApiError(409, 'An account with this email already exists. Please log in.');
  const user = await User.create({ name, email, mobile, password, role: 'customer', termsAcceptedAt: new Date() });
  res.status(201).json({ success: true, message: 'Registration successful! Please log in.', user: user.toPublic() });
});

exports.logout = (role) => (req, res) => { clearAuthCookie(res, role); res.json({ success: true, message: 'Logged out.' }); };

exports.me = (role) => asyncHandler(async (req, res) => {
  const user = await userFromCookie(req, role);
  res.json({ success: true, user: user ? user.toPublic() : null });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  req.user.name = req.body.name; req.user.mobile = req.body.mobile;
  await req.user.save();
  res.json({ success: true, message: 'Profile updated.', user: req.user.toPublic() });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword))) throw new ApiError(400, 'Current password is incorrect.');
  user.password = req.body.newPassword; await user.save();
  res.json({ success: true, message: 'Password changed successfully.' });
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const generic = { success: true, message: 'If that email is registered, a password reset link has been sent.' };
  const user = await User.findOne({ email: String(req.body.email).toLowerCase(), role: 'customer' });
  if (!user) return res.json(generic);
  const token = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
  user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save();
  const link = `${process.env.APP_URL || 'http://localhost:5000'}/user/reset-password.html?token=${token}`;
  try {
    const sent = await sendMail({ to: user.email, subject: 'Reset your ShopSmart password', html: `<p>Hi ${user.name},</p><p>Click the link below to set a new password. It is valid for 30 minutes.</p><p><a href="${link}">${link}</a></p><p>If you did not ask for this, ignore this email.</p>` });
    if (!sent && process.env.NODE_ENV !== 'production') console.log(`\n🔑 [DEV] E-mail is not configured. Password reset link for ${user.email}:\n   ${link}\n`);
  } catch (e) { console.error('Reset e-mail failed:', e.message); }
  res.json(generic);
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const hash = crypto.createHash('sha256').update(req.body.token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select('+resetTokenHash +resetTokenExpires');
  if (!user) throw new ApiError(400, 'This reset link is invalid or has expired. Please request a new one.');
  user.password = req.body.password; user.resetTokenHash = undefined; user.resetTokenExpires = undefined;
  await user.save();
  res.json({ success: true, message: 'Password reset successful. You can now log in.' });
});
