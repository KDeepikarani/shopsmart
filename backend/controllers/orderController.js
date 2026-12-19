const Order = require('../models/Order');
const Shipment = require('../models/Shipment');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { pageParams } = require('../utils/helpers');
const { buildCheckout, createCodOrder, applyStatus, decorate } = require('../services/orderService');
const { getConfig } = require('../services/pricing');
const courier = require('../services/courier');

const findMine = async (req) => {
  const o = await Order.findOne({ orderId: String(req.params.orderId).toUpperCase(), user: req.user._id });
  if (!o) throw new ApiError(404, 'Order not found.');     // also hides other customers' orders
  return o;
};

exports.preview = asyncHandler(async (req, res) => {
  const ctx = await buildCheckout(req.user, req.body, { needAddress: false });
  const cfg = ctx.config;
  res.json({ success: true, items: ctx.lines, pricing: ctx.pricing, delivery: ctx.delivery, cod: { enabled: cfg.codEnabled && ctx.pricing.total <= cfg.codMaxAmount, maxAmount: cfg.codMaxAmount } });
});
exports.placeCod = asyncHandler(async (req, res) => {
  const order = await createCodOrder(req.user, req.body);
  res.status(201).json({ success: true, message: 'Order placed successfully!', orderId: order.orderId });
});
exports.list = asyncHandler(async (req, res) => {
  const { page, limit, skip } = pageParams(req.query, 10, 50);
  const filter = { user: req.user._id };
  const [orders, total] = await Promise.all([Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit), Order.countDocuments(filter)]);
  res.json({ success: true, orders: orders.map(decorate), page, pages: Math.ceil(total / limit) || 1, total });
});
exports.get = asyncHandler(async (req, res) => res.json({ success: true, order: decorate(await findMine(req)) }));

exports.cancel = asyncHandler(async (req, res) => {
  const order = await findMine(req);
  order.cancelReason = req.body.reason || 'Cancelled by customer';
  await applyStatus(order, 'Cancelled', { note: order.cancelReason, actor: 'customer', by: 'customer' });
  res.json({ success: true, message: order.paymentStatus === 'Refunded' ? 'Order cancelled. Your refund has been started.' : 'Order cancelled.', order: decorate(order) });
});
exports.requestReturn = asyncHandler(async (req, res) => {
  const order = await findMine(req);
  const d = decorate(order);
  if (!d.canReturn) throw new ApiError(400, d.status === 'Delivered' ? `The ${d.returnWindowDays}-day return window for this order has ended.` : 'Only delivered orders can be returned.');
  order.returnReason = req.body.reason;
  await applyStatus(order, 'Return Requested', { note: req.body.reason, actor: 'customer', by: 'customer' });
  res.json({ success: true, message: 'Return requested. We will contact you shortly.', order: decorate(order) });
});
exports.tracking = asyncHandler(async (req, res) => {
  const order = await findMine(req);
  const shipment = await Shipment.findOne({ order: order._id });
  res.json({
    success: true, order: decorate(order),
    shipment: shipment ? { courier: shipment.courier, trackingNumber: shipment.trackingNumber, estimatedDelivery: shipment.estimatedDelivery || order.delivery.estimatedDelivery, events: shipment.events } : null,
    liveTracking: courier.isConfigured(),
    note: 'Status updates are entered by the ShopSmart team. This is not live GPS tracking.'
  });
});

exports.deliveryOptions = asyncHandler(async (req, res) => {
  const cfg = await getConfig();
  const amount = Number(req.query.amount) || 0;
  const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
  const options = cfg.options.filter((o) => o.enabled).map((o) => ({
    code: o.code, label: o.label, description: o.description, slots: o.slots, minDays: o.minDays, maxDays: o.maxDays,
    fee: o.freeAbove > 0 && amount >= o.freeAbove ? 0 : o.baseFee, freeAbove: o.freeAbove, earliest: day(o.minDays), latest: day(o.maxDays)
  }));
  res.json({ success: true, options, taxPercent: cfg.taxPercent, codEnabled: cfg.codEnabled, codMaxAmount: cfg.codMaxAmount });
});

exports.notifications = asyncHandler(async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(30);
  res.json({ success: true, notifications: items });
});
