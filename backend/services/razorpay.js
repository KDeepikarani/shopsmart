const crypto = require('crypto');
const Razorpay = require('razorpay');
const ApiError = require('../utils/ApiError');
let instance = null;

const isConfigured = () => {
  const id = process.env.RAZORPAY_KEY_ID || '', secret = process.env.RAZORPAY_KEY_SECRET || '';
  return id.startsWith('rzp_') && secret.length > 8;
};
function getRazorpay() {
  if (!isConfigured()) throw new ApiError(503, 'Online payment is not set up yet. Please choose Cash on Delivery, or ask the store owner to add the Razorpay keys.');
  if (!instance) instance = new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID, key_secret: process.env.RAZORPAY_KEY_SECRET });
  return instance;
}
const safeEqual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
// Razorpay checkout signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret)
const verifyPaymentSignature = (orderId, paymentId, signature) =>
  !!signature && safeEqual(crypto.createHmac('sha256', process.env.RAZORPAY_KEY_SECRET).update(`${orderId}|${paymentId}`).digest('hex'), signature);
const verifyWebhookSignature = (rawBody, signature) =>
  !!process.env.RAZORPAY_WEBHOOK_SECRET && !!signature && safeEqual(crypto.createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex'), signature);
module.exports = { isConfigured, getRazorpay, verifyPaymentSignature, verifyWebhookSignature };
