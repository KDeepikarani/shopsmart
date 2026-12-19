const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', index: true },
  productName: String,
  change: Number, stockAfter: Number,
  reason: String,
  orderId: String,
  by: String
}, { timestamps: true });
module.exports = mongoose.model('InventoryLog', schema);
