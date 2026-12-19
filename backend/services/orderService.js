const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Address = require('../models/Address');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Shipment = require('../models/Shipment');
const Notification = require('../models/Notification');
const InventoryLog = require('../models/InventoryLog');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { priceOrder } = require('./pricing');
const { getRazorpay } = require('./razorpay');
const { oid, sleep } = require('../utils/helpers');
const { FLOW, CUSTOMER_CANCEL, ADMIN_CANCEL } = require('../utils/constants');

const addrSnapshot = (a) => ({ fullName: a.fullName, mobile: a.mobile, house: a.house, street: a.street, area: a.area, city: a.city, state: a.state, pincode: a.pincode, landmark: a.landmark });

// Works out the items, the address and the server-verified price for a checkout request.
async function buildCheckout(user, body, { needAddress = true } = {}) {
  const source = body.source === 'buynow' ? 'buynow' : 'cart';
  let raw;
  if (source === 'buynow') {
    if (!body.item) throw new ApiError(400, 'No product selected.');
    raw = [body.item];
  } else {
    const cart = await Cart.findOne({ user: user._id });
    if (!cart || !cart.items.length) throw new ApiError(400, 'Your cart is empty.');
    raw = cart.items.map((i) => ({ productId: i.product, quantity: i.quantity, size: i.size, color: i.color }));
  }
  const priced = await priceOrder(raw, body.deliveryCode || 'standard', { scheduledDate: body.scheduledDate, slot: body.slot });
  let address = null;
  if (needAddress) {
    if (!body.addressId) throw new ApiError(400, 'Please select a delivery address.');
    const a = await Address.findOne({ _id: oid(body.addressId, 'Invalid address'), user: user._id });
    if (!a) throw new ApiError(400, 'Please select a valid delivery address.');
    address = addrSnapshot(a);
  }
  return { ...priced, address, source };
}

// Stock is reduced with an ATOMIC conditional update, so two customers can never buy the last unit.
async function reserveStock(lines) {
  const done = [];
  try {
    for (const l of lines) {
      const p = await Product.findOneAndUpdate({ _id: l.product, isActive: true, stock: { $gte: l.quantity } }, { $inc: { stock: -l.quantity, sold: l.quantity } }, { new: true });
      if (!p) throw new ApiError(409, `Sorry, "${l.name}" just went out of stock or has fewer units than you asked for.`);
      done.push({ line: l, stockAfter: p.stock });
    }
  } catch (e) { await releaseStock(done); throw e; }
  return done;
}
const releaseStock = async (done) => { for (const d of done) await Product.updateOne({ _id: d.line.product }, { $inc: { stock: d.line.quantity, sold: -d.line.quantity } }); };

async function createOrder({ user, lines, pricing, delivery, address, paymentMethod, source, idempotencyKey, paid = false }) {
  if (idempotencyKey) { const dup = await Order.findOne({ idempotencyKey }); if (dup) return dup; }
  const history = [{ status: 'Pending', note: 'Order placed', actor: 'customer' }];
  if (paid) history.push({ status: 'Confirmed', note: 'Payment received', actor: 'system' });
  // 1) Save the order FIRST. The unique idempotencyKey means a double-click / retry is rejected here,
  //    before stock is touched, and the original order is returned instead.
  let order;
  try {
    order = await Order.create({
      user: user._id, items: lines, address, delivery, pricing, paymentMethod,
      paymentStatus: paid ? 'Successful' : 'Pending', status: paid ? 'Confirmed' : 'Pending', statusHistory: history, idempotencyKey: idempotencyKey || undefined
    });
  } catch (e) {
    if (e.code === 11000 && idempotencyKey) { const dup = await Order.findOne({ idempotencyKey }); if (dup) return dup; }
    throw e;
  }
  // 2) Reserve stock (atomic, only if enough). If it fails the order is removed again.
  let reserved;
  try { reserved = await reserveStock(lines); }
  catch (e) { await Order.deleteOne({ _id: order._id }); throw e; }
  await Shipment.create({ order: order._id, orderId: order.orderId, user: user._id, status: order.status, estimatedDelivery: delivery.estimatedDelivery, events: history0(order) });
  await InventoryLog.insertMany(reserved.map((d) => ({ product: d.line.product, productName: d.line.name, change: -d.line.quantity, stockAfter: d.stockAfter, reason: 'Order placed', orderId: order.orderId, by: 'system' })));
  if (source === 'cart') await Cart.updateOne({ user: user._id }, { $set: { items: [] } });
  await Notification.create({ user: user._id, type: 'order', title: 'Order placed', message: `Your order ${order.orderId} for Rs.${pricing.total} was placed successfully.` });
  return order;
}
const history0 = (o) => o.statusHistory.map((h) => ({ status: h.status, note: h.note, at: h.at }));

async function createCodOrder(user, body) {
  const ctx = await buildCheckout(user, body);
  const cfg = ctx.config;
  if (!cfg.codEnabled) throw new ApiError(400, 'Cash on Delivery is currently unavailable.');
  if (ctx.pricing.total > cfg.codMaxAmount) throw new ApiError(400, `Cash on Delivery is available only up to Rs.${cfg.codMaxAmount}. Please pay online.`);
  const order = await createOrder({ user, ...ctx, paymentMethod: 'COD', idempotencyKey: body.idempotencyKey ? `cod_${user._id}_${body.idempotencyKey}` : undefined });
  // upsert: even if two duplicate requests arrive together, only ONE payment record exists per order
  await Payment.updateOne({ order: order._id }, { $setOnInsert: { user: user._id, method: 'COD', status: 'Pending', amount: ctx.pricing.total, currency: 'INR' } }, { upsert: true });
  return order;
}

// ---- Online payment: create the order ONLY after Razorpay payment is verified ----
async function refundPayment(payment, amountRupees, reason) {
  const rz = getRazorpay();
  const r = await rz.payments.refund(payment.razorpayPaymentId, { amount: Math.round(amountRupees * 100), notes: { reason: String(reason).slice(0, 200) } });
  payment.status = 'Refunded';
  payment.refund = { id: r.id, amount: amountRupees, status: r.status, reason, at: new Date() };
  await payment.save();
  return payment;
}

async function finalizeOnlinePayment(paymentId, rzPaymentId, signature, mode) {
  let payment = await Payment.findById(paymentId);
  if (payment.order) return Order.findById(payment.order);
  const claimed = await Payment.findOneAndUpdate({ _id: paymentId, order: null, finalizing: { $ne: true } }, { $set: { finalizing: true } }, { new: true }).select('+checkout');
  if (!claimed) {                                    // another request (e.g. the webhook) is creating the order right now
    for (let i = 0; i < 20; i++) { await sleep(300); payment = await Payment.findById(paymentId); if (payment.order) return Order.findById(payment.order); }
    throw new ApiError(409, 'Your payment is being processed. Please check "My Orders" in a minute.');
  }
  try {
    const snap = claimed.checkout, user = await User.findById(claimed.user);
    let order;
    try {
      order = await createOrder({ user, lines: snap.lines, pricing: snap.pricing, delivery: snap.delivery, address: snap.address, paymentMethod: 'RAZORPAY', source: snap.source, idempotencyKey: `pay_${claimed._id}`, paid: true });
    } catch (e) {
      if (e.status === 409) {                        // paid, but the item sold out meanwhile -> refund automatically
        claimed.status = 'Successful'; claimed.razorpayPaymentId = rzPaymentId; claimed.razorpaySignature = signature;
        claimed.failureReason = 'Out of stock after payment: ' + e.message;
        try { await refundPayment(claimed, claimed.amount, 'Out of stock'); }
        catch (re) { claimed.refundNote = 'AUTO-REFUND FAILED. Refund manually from the Razorpay dashboard: ' + re.message; await claimed.save(); }
        throw new ApiError(409, e.message + ' Your payment is being refunded.');
      }
      throw e;
    }
    claimed.status = 'Successful'; claimed.razorpayPaymentId = rzPaymentId; claimed.razorpaySignature = signature || claimed.razorpaySignature;
    claimed.paidAt = new Date(); claimed.order = order._id; claimed.failureReason = undefined; if (mode) claimed.paymentMode = mode;
    await claimed.save();
    return order;
  } finally { await Payment.updateOne({ _id: paymentId }, { $set: { finalizing: false } }); }
}

// ---- Status changes (used by customers, admin and shipment updates) ----
async function restoreStock(order, reason) {
  if (order.stockRestored) return;
  for (const it of order.items) {
    const p = await Product.findOneAndUpdate({ _id: it.product }, { $inc: { stock: it.quantity, sold: -it.quantity } }, { new: true });
    if (p) await InventoryLog.create({ product: p._id, productName: p.name, change: it.quantity, stockAfter: p.stock, reason, orderId: order.orderId, by: 'system' });
  }
  order.stockRestored = true;
}

async function applyStatus(order, status, { note = '', actor = 'system', location = '', by = 'admin' } = {}) {
  const cur = order.status;
  if (cur === status) throw new ApiError(400, `This order is already "${status}".`);
  if (['Cancelled', 'Refunded'].includes(cur)) throw new ApiError(400, `This order is already ${cur.toLowerCase()} and cannot be changed.`);
  if (FLOW.includes(status)) {
    if (FLOW.includes(cur) && FLOW.indexOf(status) < FLOW.indexOf(cur)) throw new ApiError(400, `Cannot move an order back from "${cur}" to "${status}".`);
    if (!FLOW.includes(cur) && !(cur === 'Return Requested' && status === 'Delivered')) throw new ApiError(400, `Cannot change an order from "${cur}" to "${status}".`);
  } else if (status === 'Cancelled') {
    const allowed = by === 'customer' ? CUSTOMER_CANCEL : ADMIN_CANCEL;
    if (!allowed.includes(cur)) throw new ApiError(400, `An order that is "${cur}" can no longer be cancelled.`);
  } else if (status === 'Return Requested') { if (cur !== 'Delivered') throw new ApiError(400, 'Only delivered orders can be returned.'); }
  else if (status === 'Returned') { if (cur !== 'Return Requested') throw new ApiError(400, 'The customer must request the return first.'); }
  else if (status === 'Refunded') { if (cur !== 'Returned') throw new ApiError(400, 'Mark the order as Returned before refunding.'); }
  else throw new ApiError(400, 'Unknown order status.');

  order.status = status;
  order.statusHistory.push({ status, note, at: new Date(), actor });

  if (status === 'Delivered') {
    order.deliveredAt = new Date();
    if (order.paymentMethod === 'COD') { order.paymentStatus = 'Successful'; await Payment.updateOne({ order: order._id }, { $set: { status: 'Successful', paidAt: new Date() } }); }
  }
  if (status === 'Cancelled') {
    await restoreStock(order, 'Order cancelled');
    const p = await Payment.findOne({ order: order._id });
    if (p && p.method === 'RAZORPAY' && p.status === 'Successful') {
      try { await refundPayment(p, p.amount, 'Order cancelled'); order.paymentStatus = 'Refunded'; }
      catch (e) { p.refundNote = 'Refund could not start automatically: ' + e.message; await p.save(); }
    }
  }
  if (status === 'Returned') await restoreStock(order, 'Return received');
  if (status === 'Refunded') {
    const p = await Payment.findOne({ order: order._id });
    if (p && p.method === 'RAZORPAY' && p.status === 'Successful') { await refundPayment(p, p.amount, 'Order returned'); }
    else if (p && p.method === 'COD') { p.status = 'Refunded'; p.refund = { amount: p.amount, status: 'manual', reason: 'COD refund handled manually', at: new Date() }; await p.save(); }
    order.paymentStatus = 'Refunded';
  }
  await order.save();
  await Shipment.updateOne({ order: order._id }, { $set: { status }, $push: { events: { status, note, location, at: new Date() } } });
  await Notification.create({ user: order.user, type: 'order', title: `Order ${status}`, message: `Your order ${order.orderId} is now "${status}".${note ? ' ' + note : ''}` });
  return order;
}

// Flags the UI uses to show/hide the Cancel and Return buttons.
function decorate(order) {
  const o = order.toObject ? order.toObject() : order;
  const days = o.items.length ? Math.min(...o.items.map((i) => (i.returnDays ?? 7))) : 0;
  o.canCancel = CUSTOMER_CANCEL.includes(o.status);
  o.returnWindowDays = days;
  o.canReturn = o.status === 'Delivered' && !!o.deliveredAt && days > 0 && Date.now() <= new Date(o.deliveredAt).getTime() + days * 86400000;
  return o;
}
module.exports = { buildCheckout, createCodOrder, createOrder, finalizeOnlinePayment, refundPayment, applyStatus, restoreStock, decorate };
