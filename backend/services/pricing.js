const mongoose = require('mongoose');
const Product = require('../models/Product');
const DeliveryConfig = require('../models/DeliveryConfig');
const ApiError = require('../utils/ApiError');
const { round2, addDays, isoDate } = require('../utils/helpers');
const { MAX_QTY_PER_ITEM } = require('../utils/constants');

async function getConfig() {
  let c = await DeliveryConfig.findOne({ key: 'default' });
  if (!c) c = await DeliveryConfig.create({ key: 'default' });
  return c;
}

// Takes [{productId, quantity, size, color}] from the browser and rebuilds every
// price from the DATABASE. Anything the browser says about prices is ignored.
async function priceItems(rawItems) {
  if (!Array.isArray(rawItems) || !rawItems.length) throw new ApiError(400, 'No products selected.');
  const ids = rawItems.map((i) => { if (!mongoose.isValidObjectId(i.productId)) throw new ApiError(400, 'Invalid product.'); return String(i.productId); });
  const products = await Product.find({ _id: { $in: ids } });
  const map = new Map(products.map((p) => [String(p._id), p]));
  const lines = rawItems.map((i) => {
    const p = map.get(String(i.productId));
    if (!p || !p.isActive) throw new ApiError(400, 'A product in your order is no longer available.');
    const qty = Number(i.quantity);
    if (!Number.isInteger(qty) || qty < 1) throw new ApiError(400, 'Invalid quantity.');
    if (qty > MAX_QTY_PER_ITEM) throw new ApiError(400, `You can order at most ${MAX_QTY_PER_ITEM} units of "${p.name}" at a time.`);
    if (p.stock < 1) throw new ApiError(409, `"${p.name}" is out of stock.`);
    if (qty > p.stock) throw new ApiError(409, `Only ${p.stock} unit(s) of "${p.name}" are available.`);
    let size = i.size || '', color = i.color || '';
    if (p.sizes.length) { if (!p.sizes.includes(size)) throw new ApiError(400, `Please select a size for "${p.name}".`); } else size = '';
    if (p.colors.length) { if (!color) color = p.colors[0]; if (!p.colors.includes(color)) throw new ApiError(400, `Invalid colour for "${p.name}".`); } else color = '';
    return { product: p._id, name: p.name, image: p.images[0] || '', price: p.price, mrp: p.mrp, quantity: qty, size, color, returnDays: p.returnDays };
  });
  return lines;
}

async function priceOrder(rawItems, deliveryCode, { scheduledDate, slot } = {}) {
  const lines = await priceItems(rawItems);
  const cfg = await getConfig();
  const opt = cfg.options.find((o) => o.code === deliveryCode && o.enabled);
  if (!opt) throw new ApiError(400, 'Please select a valid delivery option.');

  const mrpTotal = round2(lines.reduce((s, l) => s + l.mrp * l.quantity, 0));
  const itemsTotal = round2(lines.reduce((s, l) => s + l.price * l.quantity, 0));
  const fee = opt.freeAbove > 0 && itemsTotal >= opt.freeAbove ? 0 : opt.baseFee;
  const delivery = { code: opt.code, label: opt.label, fee, minDays: opt.minDays, maxDays: opt.maxDays, estimatedDelivery: addDays(new Date(), opt.maxDays), slot: '', scheduledDate: '' };

  if (opt.code === 'scheduled') {
    const lo = isoDate(addDays(new Date(), opt.minDays)), hi = isoDate(addDays(new Date(), opt.maxDays));
    if (!scheduledDate || !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDate) || scheduledDate < lo || scheduledDate > hi) throw new ApiError(400, `Choose a delivery date between ${lo} and ${hi}.`);
    if (!slot || !opt.slots.includes(slot)) throw new ApiError(400, 'Please choose a delivery time slot.');
    delivery.scheduledDate = scheduledDate; delivery.slot = slot; delivery.estimatedDelivery = new Date(scheduledDate + 'T12:00:00');
  }
  const total = round2(itemsTotal + fee);
  const pricing = {
    mrpTotal, discount: round2(mrpTotal - itemsTotal), itemsTotal, deliveryFee: fee, total,
    taxPercent: cfg.taxPercent, taxIncluded: round2((itemsTotal * cfg.taxPercent) / (100 + cfg.taxPercent)),
    itemCount: lines.reduce((s, l) => s + l.quantity, 0)
  };
  return { lines, pricing, delivery, config: cfg };
}
module.exports = { getConfig, priceItems, priceOrder };
