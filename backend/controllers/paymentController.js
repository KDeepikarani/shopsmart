const Payment = require('../models/Payment');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getRazorpay, isConfigured, verifyPaymentSignature, verifyWebhookSignature } = require('../services/razorpay');
const { buildCheckout, finalizeOnlinePayment } = require('../services/orderService');

// Step 1: the server calculates the amount and creates a Razorpay order.
exports.createOrder = asyncHandler(async (req, res) => {
  const rz = getRazorpay();
  const ctx = await buildCheckout(req.user, req.body);
  const amountPaise = Math.round(ctx.pricing.total * 100);
  if (amountPaise < 100) throw new ApiError(400, 'Amount is too small for online payment.');
  const key = req.body.idempotencyKey ? `${req.user._id}_${req.body.idempotencyKey}` : null;
  let payment = key ? await Payment.findOne({ idempotencyKey: key, order: null, status: { $in: ['Pending', 'Failed'] } }) : null;
  if (payment && payment.amount !== ctx.pricing.total) payment = null;           // basket changed -> new Razorpay order
  if (!payment) {
    const rzOrder = await rz.orders.create({ amount: amountPaise, currency: 'INR', receipt: 'ss_' + Date.now(), notes: { customer: String(req.user._id) } });
    payment = await Payment.create({
      user: req.user._id, method: 'RAZORPAY', status: 'Pending', amount: ctx.pricing.total, razorpayOrderId: rzOrder.id, idempotencyKey: key,
      checkout: { source: ctx.source, lines: ctx.lines, pricing: ctx.pricing, delivery: ctx.delivery, address: ctx.address }
    });
  }
  res.json({ success: true, keyId: process.env.RAZORPAY_KEY_ID, razorpayOrderId: payment.razorpayOrderId, amount: amountPaise, currency: 'INR',
    prefill: { name: req.user.name, email: req.user.email, contact: req.user.mobile } });
});

// Step 2: after the customer pays, the browser sends the 3 values Razorpay gave it.
// We verify the signature on the SERVER. Only then is the order created.
exports.verify = asyncHandler(async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
  if (!isConfigured()) throw new ApiError(503, 'Online payment is not configured.');
  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id, user: req.user._id });
  if (!payment) throw new ApiError(404, 'Payment not found.');
  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    if (!payment.order) { payment.status = 'Failed'; payment.failureReason = 'Signature verification failed'; await payment.save(); }
    throw new ApiError(400, 'Payment verification failed. If money was deducted it will be refunded automatically.');
  }
  const order = await finalizeOnlinePayment(payment._id, razorpay_payment_id, razorpay_signature);
  res.json({ success: true, message: 'Payment successful! Your order is confirmed.', orderId: order.orderId });
});

// Called when the customer closes the Razorpay window or the payment fails.
exports.failed = asyncHandler(async (req, res) => {
  const payment = await Payment.findOne({ razorpayOrderId: req.body.razorpay_order_id, user: req.user._id });
  if (payment && !payment.order && payment.status !== 'Successful') { payment.status = 'Failed'; payment.failureReason = String(req.body.reason || 'Payment not completed').slice(0, 200); await payment.save(); }
  res.json({ success: true });
});

exports.history = asyncHandler(async (req, res) => {
  const payments = await Payment.find({ user: req.user._id, $or: [{ order: { $ne: null } }, { status: 'Failed' }] }).sort({ createdAt: -1 }).limit(50).populate('order', 'orderId');
  res.json({ success: true, payments });
});

// Razorpay -> our server (configure the URL + secret in the Razorpay dashboard; see docs/PAYMENT_SETUP.md)
exports.webhook = asyncHandler(async (req, res) => {
  if (!process.env.RAZORPAY_WEBHOOK_SECRET) return res.status(503).json({ success: false, message: 'Webhook secret not configured.' });
  const raw = req.body;                                         // Buffer (express.raw)
  if (!verifyWebhookSignature(raw, req.headers['x-razorpay-signature'])) return res.status(400).json({ success: false, message: 'Invalid signature.' });
  const evt = JSON.parse(raw.toString('utf8'));
  const pay = evt.payload && evt.payload.payment && evt.payload.payment.entity;
  const rzOrderId = pay ? pay.order_id : evt.payload && evt.payload.order && evt.payload.order.entity.id;
  const payment = rzOrderId ? await Payment.findOne({ razorpayOrderId: rzOrderId }) : null;
  try {
    if (payment) {
      if (['payment.captured', 'order.paid'].includes(evt.event) && pay) await finalizeOnlinePayment(payment._id, pay.id, null, pay.method);
      else if (evt.event === 'payment.failed' && !payment.order) { payment.status = 'Failed'; payment.failureReason = (pay.error_description || 'Payment failed').slice(0, 200); await payment.save(); }
      else if (evt.event === 'refund.processed') { payment.status = 'Refunded'; await payment.save(); await Order.updateOne({ _id: payment.order }, { paymentStatus: 'Refunded' }); }
    }
  } catch (e) { if (!(e instanceof ApiError)) throw e; console.warn('Webhook note:', e.message); }
  res.json({ success: true });
});
