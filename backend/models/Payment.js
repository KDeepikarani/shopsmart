const mongoose = require('mongoose');
const { PAYMENT_STATUSES } = require('../utils/constants');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', default: null, index: true },
  method: { type: String, enum: ['RAZORPAY', 'COD'], required: true },
  paymentMode: String,                                   // upi / card / netbanking ... (from webhook)
  status: { type: String, enum: PAYMENT_STATUSES, default: 'Pending', index: true },
  amount: { type: Number, required: true },              // in rupees
  currency: { type: String, default: 'INR' },
  razorpayOrderId: { type: String, index: { unique: true, sparse: true } },
  razorpayPaymentId: { type: String, index: true },
  razorpaySignature: String,
  idempotencyKey: String,
  failureReason: String,
  paidAt: Date,
  refund: { id: String, amount: Number, status: String, reason: String, at: Date },
  refundNote: String,
  finalizing: { type: Boolean, default: false },         // internal lock: prevents duplicate orders
  checkout: { type: mongoose.Schema.Types.Mixed, select: false }   // snapshot used to create the order after payment
}, { timestamps: true });
module.exports = mongoose.model('Payment', schema);
