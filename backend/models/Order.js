const mongoose = require('mongoose');
const crypto = require('crypto');
const { ORDER_STATUSES, PAYMENT_STATUSES } = require('../utils/constants');

const itemSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  name: String, image: String, price: Number, mrp: Number, quantity: Number, size: String, color: String, returnDays: { type: Number, default: 7 }
}, { _id: false });

const schema = new mongoose.Schema({
  orderId: { type: String, unique: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: [itemSchema],
  address: { fullName: String, mobile: String, house: String, street: String, area: String, city: String, state: String, pincode: String, landmark: String },
  delivery: { code: String, label: String, fee: Number, minDays: Number, maxDays: Number, estimatedDelivery: Date, slot: String, scheduledDate: String },
  pricing: { mrpTotal: Number, discount: Number, itemsTotal: Number, deliveryFee: Number, total: Number, taxPercent: Number, taxIncluded: Number, itemCount: Number },
  paymentMethod: { type: String, enum: ['RAZORPAY', 'COD'], required: true },
  paymentStatus: { type: String, enum: PAYMENT_STATUSES, default: 'Pending' },
  status: { type: String, enum: ORDER_STATUSES, default: 'Pending', index: true },
  statusHistory: [{ _id: false, status: String, note: String, at: { type: Date, default: Date.now }, actor: String }],
  idempotencyKey: { type: String, index: { unique: true, sparse: true } },   // stops double submissions creating 2 orders
  deliveredAt: Date,
  stockRestored: { type: Boolean, default: false },
  cancelReason: String,
  returnReason: String
}, { timestamps: true });

schema.pre('validate', function () {
  if (!this.orderId) {
    const d = new Date();
    const ymd = String(d.getFullYear()).slice(2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
    this.orderId = `SS${ymd}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
});
module.exports = mongoose.model('Order', schema);
