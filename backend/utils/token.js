const jwt = require('jsonwebtoken');
// Customers and admins use DIFFERENT cookies so one can never act as the other.
const COOKIE = { customer: 'ss_token', admin: 'ss_admin_token' };
const cookieOpts = () => ({
  httpOnly: true,                                   // JavaScript in the browser cannot read it
  secure: process.env.COOKIE_SECURE === 'true',
  sameSite: process.env.COOKIE_SAMESITE || 'lax',
  path: '/'
});
function setAuthCookie(res, user, remember = false) {
  const long = remember && user.role === 'customer';
  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: long ? '30d' : (process.env.JWT_EXPIRES_IN || '1d') });
  const opts = cookieOpts();
  if (long) opts.maxAge = 30 * 24 * 3600 * 1000;    // "Remember me"
  res.cookie(COOKIE[user.role], token, opts);
}
const clearAuthCookie = (res, role) => res.clearCookie(COOKIE[role], cookieOpts());
module.exports = { COOKIE, setAuthCookie, clearAuthCookie };
