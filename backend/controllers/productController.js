const Product = require('../models/Product');
const Category = require('../models/Category');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { escapeRegex, slugify, oid, pageParams, lowStockIds } = require('../utils/helpers');
const mongoose = require('mongoose');

const SORTS = { newest: { createdAt: -1 }, price_asc: { price: 1 }, price_desc: { price: -1 }, popularity: { sold: -1 }, rating: { rating: -1, numReviews: -1 }, discount: { discountPercent: -1 } };

async function buildFilter(q, admin = false) {
  const f = {};
  if (!admin) f.isActive = true;
  else if (q.status === 'active') f.isActive = true; else if (q.status === 'inactive') f.isActive = false;
  if (q.category) {
    const c = mongoose.isValidObjectId(q.category) ? await Category.findById(q.category) : await Category.findOne({ slug: q.category });
    f.category = c ? c._id : null;
  }
  if (q.search) {
    const terms = String(q.search).split(/\s+/).filter(Boolean).slice(0, 6);
    f.$and = terms.map((t) => { const r = new RegExp(escapeRegex(t), 'i'); return { $or: [{ name: r }, { brand: r }, { tags: r }, { description: r }] }; });
  }
  const min = parseFloat(q.minPrice), max = parseFloat(q.maxPrice);
  if (!isNaN(min) || !isNaN(max)) { f.price = {}; if (!isNaN(min)) f.price.$gte = min; if (!isNaN(max)) f.price.$lte = max; }
  if (q.featured === 'true') f.isFeatured = true;
  if (q.trending === 'true') f.isTrending = true;
  if (q.inStock === 'true') f.stock = { $gt: 0 };
  if (admin && q.stock === 'low') f._id = { $in: await lowStockIds(Product) };
  if (admin && q.stock === 'out') f.stock = 0;
  return f;
}
async function list(req, res, admin) {
  const { page, limit, skip } = pageParams(req.query, 12, 48);
  const filter = await buildFilter(req.query, admin);
  const sort = { ...(SORTS[req.query.sort] || SORTS.newest), _id: 1 };
  const [products, total] = await Promise.all([
    Product.find(filter).populate('category', 'name slug').sort(sort).skip(skip).limit(limit),
    Product.countDocuments(filter)
  ]);
  res.json({ success: true, products, page, pages: Math.ceil(total / limit) || 1, total });
}
exports.listProducts = asyncHandler((req, res) => list(req, res, false));
exports.adminListProducts = asyncHandler((req, res) => list(req, res, true));

exports.getProduct = asyncHandler(async (req, res) => {
  const p = await Product.findById(oid(req.params.id, 'Product not found')).populate('category', 'name slug');
  if (!p || !p.isActive) throw new ApiError(404, 'Product not found.');
  res.json({ success: true, product: p });
});
exports.related = asyncHandler(async (req, res) => {
  const p = await Product.findById(oid(req.params.id, 'Product not found'));
  if (!p) throw new ApiError(404, 'Product not found.');
  const products = await Product.find({ category: p.category, _id: { $ne: p._id }, isActive: true }).sort({ sold: -1 }).limit(8).populate('category', 'name slug');
  res.json({ success: true, products });
});

// ---------- admin product CRUD ----------
const toList = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean);
function pick(b) {
  const d = {};
  ['name', 'description', 'category', 'brand', 'sellerName', 'returnPolicy'].forEach((k) => { if (b[k] !== undefined) d[k] = b[k]; });
  ['mrp', 'price', 'stock', 'lowStockThreshold', 'returnDays', 'rating'].forEach((k) => { if (b[k] !== undefined && b[k] !== '') d[k] = Number(b[k]); });
  ['isActive', 'isFeatured', 'isTrending'].forEach((k) => { if (b[k] !== undefined) d[k] = b[k] === true || b[k] === 'true'; });
  ['images', 'colors', 'sizes', 'tags'].forEach((k) => { if (b[k] !== undefined) d[k] = toList(b[k]); });
  if (b.specifications !== undefined) d.specifications = (Array.isArray(b.specifications) ? b.specifications : []).filter((s) => s && s.key && s.value).map((s) => ({ key: String(s.key), value: String(s.value) }));
  if (d.price === undefined && b.discountPercent !== undefined && d.mrp) d.price = Math.round(d.mrp * (1 - Number(b.discountPercent) / 100));
  return d;
}
async function checkCategory(id) { if (!mongoose.isValidObjectId(id) || !(await Category.exists({ _id: id }))) throw new ApiError(400, 'Please choose a valid category.'); }
exports.createProduct = asyncHandler(async (req, res) => {
  const d = pick(req.body); await checkCategory(d.category);
  if (!d.images || !d.images.length) throw new ApiError(400, 'Add at least one product image.');
  const p = await Product.create(d);
  res.status(201).json({ success: true, message: 'Product created.', product: p });
});
exports.updateProduct = asyncHandler(async (req, res) => {
  const p = await Product.findById(oid(req.params.id, 'Product not found'));
  if (!p) throw new ApiError(404, 'Product not found.');
  const d = pick(req.body); if (d.category) await checkCategory(d.category);
  p.set(d); await p.save();
  res.json({ success: true, message: 'Product updated.', product: p });
});
exports.deleteProduct = asyncHandler(async (req, res) => {
  const p = await Product.findByIdAndDelete(oid(req.params.id, 'Product not found'));
  if (!p) throw new ApiError(404, 'Product not found.');
  await Promise.all([Cart.updateMany({}, { $pull: { items: { product: p._id } } }), Wishlist.updateMany({}, { $pull: { products: p._id } }), Review.deleteMany({ product: p._id })]);
  res.json({ success: true, message: 'Product deleted.' });
});

// ---------- categories ----------
exports.listCategories = asyncHandler(async (req, res) => {
  const filter = req.query.all === 'true' && req.isAdmin ? {} : { isActive: true };
  const cats = await Category.find(filter).sort({ name: 1 });
  const out = await Promise.all(cats.map(async (c) => ({ ...c.toObject(), productCount: await Product.countDocuments({ category: c._id, ...(req.isAdmin ? {} : { isActive: true }) }) })));
  res.json({ success: true, categories: out });
});
exports.createCategory = asyncHandler(async (req, res) => {
  const c = await Category.create({ name: req.body.name, slug: slugify(req.body.name), icon: req.body.icon || 'bi-tag', description: req.body.description || '', isActive: req.body.isActive !== false });
  res.status(201).json({ success: true, message: 'Category added.', category: c });
});
exports.updateCategory = asyncHandler(async (req, res) => {
  const c = await Category.findById(oid(req.params.id, 'Category not found'));
  if (!c) throw new ApiError(404, 'Category not found.');
  if (req.body.name) { c.name = req.body.name; c.slug = slugify(req.body.name); }
  ['icon', 'description'].forEach((k) => { if (req.body[k] !== undefined) c[k] = req.body[k]; });
  if (req.body.isActive !== undefined) c.isActive = !!req.body.isActive;
  await c.save();
  res.json({ success: true, message: 'Category updated.', category: c });
});
exports.deleteCategory = asyncHandler(async (req, res) => {
  const id = oid(req.params.id, 'Category not found');
  const n = await Product.countDocuments({ category: id });
  if (n) throw new ApiError(400, `This category still has ${n} product(s). Move them to another category first.`);
  const c = await Category.findByIdAndDelete(id);
  if (!c) throw new ApiError(404, 'Category not found.');
  res.json({ success: true, message: 'Category deleted.' });
});

// ---------- reviews ----------
async function refreshRating(productId) {
  const rs = await Review.find({ product: productId }).select('rating');
  const avg = rs.length ? rs.reduce((s, r) => s + r.rating, 0) / rs.length : 0;
  await Product.updateOne({ _id: productId }, { rating: Math.round(avg * 10) / 10, numReviews: rs.length });
}
exports.refreshRating = refreshRating;
exports.listReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ product: oid(req.params.id, 'Product not found') }).sort({ createdAt: -1 }).limit(50).select('userName rating comment createdAt');
  res.json({ success: true, reviews });
});
exports.addReview = asyncHandler(async (req, res) => {
  const pid = oid(req.params.id, 'Product not found');
  const delivered = await Order.find({ user: req.user._id, status: 'Delivered', 'items.product': pid }).select('_id');
  if (!delivered.length) throw new ApiError(403, 'Only customers who have received this product can review it.');
  const reviewed = await Review.find({ user: req.user._id, product: pid }).select('order');
  const used = new Set(reviewed.map((r) => String(r.order)));
  const order = delivered.find((o) => !used.has(String(o._id)));
  if (!order) throw new ApiError(409, 'You have already reviewed this purchase.');
  const r = await Review.create({ product: pid, user: req.user._id, order: order._id, userName: req.user.name, rating: Number(req.body.rating), comment: req.body.comment });
  await refreshRating(pid);
  res.status(201).json({ success: true, message: 'Thank you! Your review was saved.', review: r });
});
