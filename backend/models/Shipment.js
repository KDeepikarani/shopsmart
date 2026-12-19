const mongoose = require('mongoose');
// Admin-managed shipment record. (Live courier tracking would need a courier API - see docs/DELIVERY_SETUP.md)
const schema = new mongoose.Schema({
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  orderId: { type: String, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true },
  courier: { type: String, default: '' },
  trackingNumber: { type: String, default: '' },
  estimatedDelivery: Date,
  status: { type: String, default: 'Pending' },
  source: { type: String, enum: ['manual', 'courier-api'], default: 'manual' },
  events: [{ _id: false, status: String, note: String, location: String, at: { type: Date, default: Date.now } }]
}, { timestamps: true });
module.exports = mongoose.model('Shipment', schema);
