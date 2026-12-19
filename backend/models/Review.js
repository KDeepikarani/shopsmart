const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  userName: { type: String, required: true },
  rating: { type: Number, required: [true, 'Rating is required'], min: [1, 'Rating must be 1-5'], max: [5, 'Rating must be 1-5'] },
  comment: { type: String, required: [true, 'Please write a short review'], trim: true, minlength: [5, 'Review must be at least 5 characters'], maxlength: 1000 }
}, { timestamps: true });
schema.index({ user: 1, product: 1, order: 1 }, { unique: true });   // one review per purchase
module.exports = mongoose.model('Review', schema);
