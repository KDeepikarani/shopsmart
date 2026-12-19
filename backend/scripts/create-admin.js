// Creates (or resets the password of) an ADMIN account. Run:  npm run create-admin
// Nothing is hard-coded: you type your own e-mail and password.
// For automation you may set ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD as environment variables.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const readline = require('readline');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { PASSWORD_RE, MOBILE_RE } = require('../utils/constants');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
function ask(q, hidden = false) {
  return new Promise((resolve) => {
    if (hidden) { process.stdout.write(q); const orig = rl._writeToOutput; rl._writeToOutput = () => {}; rl.question('', (a) => { rl._writeToOutput = orig; process.stdout.write('\n'); resolve(a.trim()); }); }
    else rl.question(q, (a) => resolve(a.trim()));
  });
}
(async () => {
  await connectDB();
  console.log('\n--- Create ShopSmart admin ---');
  const name = process.env.ADMIN_NAME || (await ask('Admin name: '));
  const email = (process.env.ADMIN_EMAIL || (await ask('Admin email: '))).toLowerCase();
  const mobile = process.env.ADMIN_MOBILE || (await ask('Admin mobile (10 digits): '));
  const password = process.env.ADMIN_PASSWORD || (await ask('Admin password (8+ chars, upper, lower, number): ', true));
  if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('That email is not valid.');
  if (!MOBILE_RE.test(mobile)) throw new Error('Mobile must be a 10-digit Indian number starting with 6-9.');
  if (!PASSWORD_RE.test(password)) throw new Error('Password must be 8-64 characters with an uppercase letter, a lowercase letter and a number.');
  const existing = await User.findOne({ email });
  if (existing && existing.role !== 'admin') throw new Error('A CUSTOMER account already uses this email. Use a different email for the admin.');
  if (existing) { existing.password = password; existing.name = name || existing.name; existing.isActive = true; await existing.save(); console.log(`\n✅ Admin password reset for ${email}`); }
  else { await User.create({ name, email, mobile, password, role: 'admin' }); console.log(`\n✅ Admin created: ${email}`); }
  console.log('Log in at  /admin/login.html');
  rl.close(); await mongoose.disconnect();
})().catch(async (e) => { console.error('\n❌', e.message); rl.close(); await mongoose.disconnect(); process.exit(1); });
