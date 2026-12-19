// Removes HTML tags and control characters from every text the browser sends
// (passwords are left untouched). This protects against stored XSS.
const SKIP = new Set(['password', 'currentPassword', 'newPassword', 'confirmPassword']);
function clean(v, key) {
  if (typeof v === 'string') return SKIP.has(key) ? v : v.replace(/<[^>]*>/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  if (Array.isArray(v)) return v.map((x) => clean(x, key));
  if (v && typeof v === 'object') { for (const k of Object.keys(v)) v[k] = clean(v[k], k); }
  return v;
}
module.exports = (req, res, next) => { if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) clean(req.body); next(); };
