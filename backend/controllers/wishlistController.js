const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { oid } = require('../utils/helpers');
const { addItem } = require('./cartController');

const getOrCreate = async (u) => (await Wishlist.findOne({ user: u })) || Wishlist.create({ user: u, products: [] });

exports.get = asyncHandler(async (req, res) => {
  const w = await Wishlist.findOne({ user: req.user._id }).populate({ path: 'products', populate: { path: 'category', select: 'name slug' } });
  const products = w ? w.products.filter(Boolean) : [];
  res.json({ success: true, products, count: products.length, ids: products.map((p) => p._id) });
});
exports.ids = asyncHandler(async (req, res) => {
  const w = await Wishlist.findOne({ user: req.user._id });
  res.json({ success: true, ids: w ? w.products : [], count: w ? w.products.length : 0 });
});
exports.count = asyncHandler(async (req, res) => { const w = await Wishlist.findOne({ user: req.user._id }); res.json({ success: true, count: w ? w.products.length : 0 }); });

exports.add = asyncHandler(async (req, res) => {
  const pid = oid(req.body.productId, 'Product not found');
  const p = await Product.findOne({ _id: pid, isActive: true });
  if (!p) throw new ApiError(404, 'Product not found.');
  await getOrCreate(req.user._id);
  // $addToSet makes duplicates impossible even if the button is clicked twice quickly
  const w = await Wishlist.findOneAndUpdate({ user: req.user._id }, { $addToSet: { products: p._id } }, { new: true });
  res.json({ success: true, message: 'Added to wishlist.', count: w.products.length });
});
exports.remove = asyncHandler(async (req, res) => {
  const w = await Wishlist.findOneAndUpdate({ user: req.user._id }, { $pull: { products: oid(req.params.productId, 'Product not found') } }, { new: true });
  res.json({ success: true, message: 'Removed from wishlist.', count: w ? w.products.length : 0 });
});
exports.moveToCart = asyncHandler(async (req, res) => {
  const pid = oid(req.params.productId, 'Product not found');
  const cartCount = await addItem(req.user._id, { productId: pid, quantity: 1 });   // throws if a size must be chosen / out of stock
  const w = await Wishlist.findOneAndUpdate({ user: req.user._id }, { $pull: { products: pid } }, { new: true });
  res.json({ success: true, message: 'Moved to cart.', count: w ? w.products.length : 0, cartCount });
});
