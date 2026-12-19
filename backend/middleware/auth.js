const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { COOKIE } = require('../utils/token');

// Reads the cookie for the given role and returns the user (or null).
async function userFromCookie(req, role) {
  const token = req.cookies && req.cookies[COOKIE[role]];
  if (!token) return null;
  let decoded;
  try { decoded = jwt.verify(token, process.env.JWT_SECRET); } catch { return null; }
  if (decoded.role !== role) return null;
  const user = await User.findById(decoded.id);
  if (!user || !user.isActive || user.role !== role) return null;
  return user;
}

// The role is checked here on the SERVER, never trusted from the browser.
const protect = (role) => asyncHandler(async (req, res, next) => {
  const user = await userFromCookie(req, role);
  if (!user) throw new ApiError(401, role === 'admin' ? 'Admin login required.' : 'Please log in to continue.');
  req.user = user;
  next();
});

module.exports = { customerOnly: protect('customer'), adminOnly: protect('admin'), userFromCookie };
