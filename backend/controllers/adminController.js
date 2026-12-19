const User = require('../models/User');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Shipment = require('../models/Shipment');
const Review = require('../models/Review');
const InventoryLog = require('../models/InventoryLog');
const DeliveryConfig = require('../models/DeliveryConfig');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { oid, pageParams, escapeRegex, lowStockIds } = require('../utils/helpers');
const { ORDER_STATUSES } = require('../utils/constants');
const { applyStatus, refundPayment, decorate } = require('../services/orderService');
const { getConfig } = require('../services/pricing');
const { refreshRating } = require('./productController');

// ---------------- dashboard ----------------
exports.dashboard = asyncHandler(async (req, res) => {
  const since = new Date(); since.setMonth(since.getMonth() - 5); since.setDate(1); since.setHours(0, 0, 0, 0);
  const [totalProducts, totalCategories, totalCustomers, totalOrders, pending, delivered, cancelled, outOfStock, paidOrders, recentOrders, recentUsers, cats, allLow] = await Promise.all([
    Product.countDocuments(), Category.countDocuments(), User.countDocuments({ role: 'customer' }), Order.countDocuments(),
    Order.countDocuments({ status: 'Pending' }), Order.countDocuments({ status: 'Delivered' }), Order.countDocuments({ status: 'Cancelled' }),
    Product.countDocuments({ stock: 0 }),
    Order.find({ createdAt: { $gte: since } }).select('createdAt pricing.total paymentStatus status'),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name'),
    User.find({ role: 'customer' }).sort({ createdAt: -1 }).limit(6).select('name email createdAt'),
    Category.find().select('name'),
    Product.find({ stock: { $gt: 0 } }).select('name stock lowStockThreshold images').sort({ stock: 1 }).limit(60)
  ]);
  const lowStock = allLow.filter((p) => p.stock <= p.lowStockThreshold).slice(0, 8);
  const totalSalesDocs = await Order.find({ paymentStatus: 'Successful' }).select('pricing.total');
  const totalSales = totalSalesDocs.reduce((s, o) => s + (o.pricing.total || 0), 0);
  const months = [];
  for (let i = 5; i >= 0; i--) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - i); months.push({ key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleString('en-IN', { month: 'short', year: '2-digit' }), orders: 0, sales: 0 }); }
  paidOrders.forEach((o) => { const m = months.find((x) => x.key === `${o.createdAt.getFullYear()}-${o.createdAt.getMonth()}`); if (m) { m.orders++; if (o.paymentStatus === 'Successful') m.sales += o.pricing.total || 0; } });
  const categoryDistribution = await Promise.all(cats.map(async (c) => ({ name: c.name, count: await Product.countDocuments({ category: c._id }) })));
  const statusDistribution = await Promise.all(ORDER_STATUSES.map(async (s) => ({ status: s, count: await Order.countDocuments({ status: s }) })));
  res.json({ success: true,
    stats: { totalProducts, totalCategories, totalCustomers, totalOrders, pendingOrders: pending, deliveredOrders: delivered, cancelledOrders: cancelled, totalSales, lowStockCount: lowStock.length, outOfStockCount: outOfStock },
    monthly: months, categoryDistribution: categoryDistribution.filter((c) => c.count), statusDistribution: statusDistribution.filter((s) => s.count),
    recentOrders, recentUsers, lowStock });
});

// ---------------- customers ----------------
exports.users = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 15, 100);
  const f = { role: 'customer' };
  if (req.query.search) { const r = new RegExp(escapeRegex(req.query.search), 'i'); f.$or = [{ name: r }, { email: r }, { mobile: r }]; }
  const [users, total] = await Promise.all([User.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit), User.countDocuments(f)]);
  const out = await Promise.all(users.map(async (u) => ({ ...u.toPublic(), orders: await Order.countDocuments({ user: u._id }) })));
  res.json({ success: true, users: out, page, pages: Math.ceil(total / limit) || 1, total });
});
exports.userDetail = asyncHandler(async (req, res) => {
  const u = await User.findOne({ _id: oid(req.params.id, 'Customer not found'), role: 'customer' });
  if (!u) throw new ApiError(404, 'Customer not found.');
  const orders = await Order.find({ user: u._id }).sort({ createdAt: -1 }).limit(30).select('orderId status paymentStatus pricing.total createdAt');
  res.json({ success: true, user: u.toPublic(), orders });
});
exports.setUserStatus = asyncHandler(async (req, res) => {
  const u = await User.findOne({ _id: oid(req.params.id, 'Customer not found'), role: 'customer' });
  if (!u) throw new ApiError(404, 'Customer not found.');
  u.isActive = !!req.body.isActive; await u.save();
  res.json({ success: true, message: u.isActive ? 'Account activated.' : 'Account deactivated.', user: u.toPublic() });
});

// ---------------- orders ----------------
exports.orders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 15, 100);
  const f = {};
  if (req.query.status) f.status = req.query.status;
  if (req.query.search) {
    const r = new RegExp(escapeRegex(req.query.search), 'i');
    const us = await User.find({ $or: [{ name: r }, { email: r }] }).select('_id');
    f.$or = [{ orderId: r }, { user: { $in: us.map((u) => u._id) } }];
  }
  const [orders, total] = await Promise.all([Order.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email mobile'), Order.countDocuments(f)]);
  res.json({ success: true, orders, page, pages: Math.ceil(total / limit) || 1, total });
});
const findOrder = async (id) => { const o = await Order.findOne({ orderId: String(id).toUpperCase() }); if (!o) throw new ApiError(404, 'Order not found.'); return o; };
exports.orderDetail = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.orderId);
  const [user, payment, shipment] = await Promise.all([User.findById(order.user).select('name email mobile'), Payment.findOne({ order: order._id }), Shipment.findOne({ order: order._id })]);
  res.json({ success: true, order: decorate(order), user, payment, shipment });
});
exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.orderId);
  await applyStatus(order, req.body.status, { note: req.body.note || '', actor: 'admin', by: 'admin' });
  res.json({ success: true, message: `Order marked as ${req.body.status}.`, order: decorate(order) });
});

// ---------------- shipments ----------------
exports.shipments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 15, 100);
  const f = {};
  if (req.query.status) f.status = req.query.status;
  if (req.query.search) f.orderId = new RegExp(escapeRegex(req.query.search), 'i');
  const [shipments, total] = await Promise.all([Shipment.find(f).sort({ updatedAt: -1 }).skip(skip).limit(limit).populate('order', 'status address.city address.state items.name delivery.label'), Shipment.countDocuments(f)]);
  res.json({ success: true, shipments, page, pages: Math.ceil(total / limit) || 1, total });
});
exports.updateShipment = asyncHandler(async (req, res) => {
  const order = await findOrder(req.params.orderId);
  const ship = await Shipment.findOne({ order: order._id });
  if (!ship) throw new ApiError(404, 'Shipment not found.');
  const { courier, trackingNumber, estimatedDelivery, status, note, location } = req.body;
  if (courier !== undefined) ship.courier = courier;
  if (trackingNumber !== undefined) ship.trackingNumber = trackingNumber;
  if (estimatedDelivery) ship.estimatedDelivery = new Date(estimatedDelivery);
  await ship.save();
  if (status && status !== order.status) await applyStatus(order, status, { note: note || '', location: location || '', actor: 'admin', by: 'admin' });
  else if (note) { ship.events.push({ status: order.status, note, location: location || '', at: new Date() }); await ship.save(); }
  res.json({ success: true, message: 'Shipment updated.', shipment: await Shipment.findOne({ order: order._id }) });
});

// ---------------- payments ----------------
exports.payments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 15, 100);
  const f = {};
  if (req.query.status) f.status = req.query.status;
  if (req.query.method) f.method = req.query.method;
  if (req.query.search) {
    const r = new RegExp(escapeRegex(req.query.search), 'i');
    const os = await Order.find({ orderId: r }).select('_id');
    f.$or = [{ razorpayPaymentId: r }, { razorpayOrderId: r }, { order: { $in: os.map((o) => o._id) } }];
  }
  const [payments, total] = await Promise.all([Payment.find(f).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email').populate('order', 'orderId status'), Payment.countDocuments(f)]);
  res.json({ success: true, payments, page, pages: Math.ceil(total / limit) || 1, total });
});
exports.refund = asyncHandler(async (req, res) => {
  const p = await Payment.findById(oid(req.params.id, 'Payment not found'));
  if (!p) throw new ApiError(404, 'Payment not found.');
  const order = p.order ? await Order.findById(p.order) : null;
  if (p.status !== 'Successful') throw new ApiError(400, 'Only successful payments can be refunded.');
  if (p.method !== 'RAZORPAY') throw new ApiError(400, 'Cash on Delivery payments are refunded manually.');
  if (order && !['Cancelled', 'Returned', 'Return Requested'].includes(order.status)) throw new ApiError(400, 'Cancel the order (or mark it Returned) before refunding.');
  await refundPayment(p, p.amount, req.body.reason || 'Refund by admin');
  if (order) { order.paymentStatus = 'Refunded'; if (order.status === 'Returned') order.status = 'Refunded', order.statusHistory.push({ status: 'Refunded', note: 'Refund issued', at: new Date(), actor: 'admin' }); await order.save(); }
  res.json({ success: true, message: 'Refund started with Razorpay.', payment: p });
});

// ---------------- inventory ----------------
exports.inventory = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 20, 100);
  const f = {};
  if (req.query.filter === 'out') f.stock = 0;
  const lowIds = await lowStockIds(Product);
  if (req.query.filter === 'low') f._id = { $in: lowIds };
  if (req.query.search) f.name = new RegExp(escapeRegex(req.query.search), 'i');
  const [products, total, low, out] = await Promise.all([
    Product.find(f).select('name images stock lowStockThreshold price sold isActive').sort({ stock: 1 }).skip(skip).limit(limit), Product.countDocuments(f),
    Promise.resolve(lowIds.length), Product.countDocuments({ stock: 0 })
  ]);
  res.json({ success: true, products, page, pages: Math.ceil(total / limit) || 1, total, lowCount: low, outCount: out });
});
exports.updateStock = asyncHandler(async (req, res) => {
  const stock = Number(req.body.stock);
  if (!Number.isInteger(stock) || stock < 0) throw new ApiError(400, 'Stock must be a whole number, 0 or more.');   // never negative
  const p = await Product.findById(oid(req.params.id, 'Product not found'));
  if (!p) throw new ApiError(404, 'Product not found.');
  const change = stock - p.stock; p.stock = stock; await p.save();
  await InventoryLog.create({ product: p._id, productName: p.name, change, stockAfter: stock, reason: req.body.reason || 'Manual adjustment', by: req.user.email });
  res.json({ success: true, message: 'Stock updated.', product: p });
});
exports.inventoryLogs = asyncHandler(async (req, res) => res.json({ success: true, logs: await InventoryLog.find().sort({ createdAt: -1 }).limit(50) }));

// ---------------- reviews ----------------
exports.reviews = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 15, 100);
  const [reviews, total] = await Promise.all([Review.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate('product', 'name'), Review.countDocuments()]);
  res.json({ success: true, reviews, page, pages: Math.ceil(total / limit) || 1, total });
});
exports.deleteReview = asyncHandler(async (req, res) => {
  const r = await Review.findByIdAndDelete(oid(req.params.id, 'Review not found'));
  if (!r) throw new ApiError(404, 'Review not found.');
  await refreshRating(r.product);
  res.json({ success: true, message: 'Review deleted.' });
});

// ---------------- delivery settings ----------------
exports.getSettings = asyncHandler(async (req, res) => res.json({ success: true, config: await getConfig() }));
exports.saveSettings = asyncHandler(async (req, res) => {
  const cfg = await getConfig();
  const b = req.body;
  if (Array.isArray(b.options)) {
    for (const o of b.options) {
      if (!(Number(o.baseFee) >= 0) || !(Number(o.minDays) >= 0) || Number(o.maxDays) < Number(o.minDays)) throw new ApiError(400, `Check the fee and days for "${o.label}".`);
    }
    cfg.options = b.options.map((o) => ({ code: o.code, label: o.label, description: o.description || '', baseFee: Number(o.baseFee), freeAbove: Number(o.freeAbove) || 0, minDays: Number(o.minDays), maxDays: Number(o.maxDays), enabled: !!o.enabled, slots: (Array.isArray(o.slots) ? o.slots : String(o.slots || '').split(',')).map((s) => s.trim()).filter(Boolean) }));
    if (!cfg.options.some((o) => o.enabled)) throw new ApiError(400, 'Keep at least one delivery option enabled.');
  }
  if (b.taxPercent !== undefined) cfg.taxPercent = Number(b.taxPercent);
  if (b.codEnabled !== undefined) cfg.codEnabled = !!b.codEnabled;
  if (b.codMaxAmount !== undefined) cfg.codMaxAmount = Number(b.codMaxAmount);
  await cfg.save();
  res.json({ success: true, message: 'Settings saved.', config: cfg });
});
