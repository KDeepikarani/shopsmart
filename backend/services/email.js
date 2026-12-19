const nodemailer = require('nodemailer');
let transporter = null;
const configured = () => !!process.env.SMTP_HOST && !!process.env.SMTP_USER;
async function sendMail({ to, subject, html }) {
  if (!configured()) return false;
  if (!transporter) transporter = nodemailer.createTransport({ host: process.env.SMTP_HOST, port: Number(process.env.SMTP_PORT) || 587, secure: Number(process.env.SMTP_PORT) === 465, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
  await transporter.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html });
  return true;
}
module.exports = { sendMail, configured };
