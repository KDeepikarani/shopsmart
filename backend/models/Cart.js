const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },   // one cart per customer
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    quantity: { type: Number, required: true, min: 1, max: 10 },
    size: { type: String, default: '' },
    color: { type: String, default: '' }
  }]
}, { timestamps: true });
module.exports = mongoose.model('Cart', schema);
