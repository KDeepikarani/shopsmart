const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: [true, 'Product name is required'], trim: true, maxlength: 150, index: true },
  description: { type: String, required: [true, 'Description is required'], maxlength: 4000 },
  category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'], index: true },
  brand: { type: String, default: '', trim: true },
  images: { type: [String], default: [] },
  mrp: { type: Number, required: [true, 'Original price is required'], min: [1, 'Original price must be at least 1'] },
  price: { type: Number, required: [true, 'Selling price is required'], min: [1, 'Selling price must be at least 1'], index: true },
  discountPercent: { type: Number, default: 0 },
  stock: { type: Number, required: true, min: [0, 'Stock cannot be negative'], default: 0, validate: { validator: Number.isInteger, message: 'Stock must be a whole number' } },
  lowStockThreshold: { type: Number, default: 5, min: 0 },
  rating: { type: Number, default: 0, min: 0, max: 5 },
  numReviews: { type: Number, default: 0 },
  sold: { type: Number, default: 0 },
  specifications: [{ _id: false, key: String, value: String }],
  colors: { type: [String], default: [] },
  sizes: { type: [String], default: [] },
  tags: { type: [String], default: [] },
  sellerName: { type: String, default: 'ShopSmart Retail' },
  returnDays: { type: Number, default: 7, min: 0 },
  returnPolicy: { type: String, default: '7-day easy return if the product is unused and in original packaging.' },
  isActive: { type: Boolean, default: true, index: true },
  isFeatured: { type: Boolean, default: false },
  isTrending: { type: Boolean, default: false }
}, { timestamps: true });

schema.pre('validate', function () {
  if (this.price > this.mrp) this.invalidate('price', 'Selling price cannot be more than the original price');
  this.discountPercent = this.mrp > 0 ? Math.max(0, Math.round(((this.mrp - this.price) / this.mrp) * 100)) : 0;
});
module.exports = mongoose.model('Product', schema);
