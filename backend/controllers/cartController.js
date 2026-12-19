const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { oid, round2 } = require('../utils/helpers');
const { getConfig } = require('../services/pricing');
const { MAX_QTY_PER_ITEM } = require('../utils/constants');

async function getOrCreate(userId) { return (await Cart.findOne({ user: userId })) || Cart.create({ user: userId, items: [] }); }
const countOf = (cart) => cart.items.reduce((s, i) => s + i.quantity, 0);   // TOTAL quantity, not distinct products

async function view(userId) {
  const cart = await Cart.findOne({ user: userId }).populate('items.product', 'name images price mrp stock isActive sizes colors discountPercent');
  if (!cart) return { items: [], count: 0, summary: { mrpTotal: 0, discount: 0, itemsTotal: 0, deliveryFee: 0, total: 0 } };
  let changed = false;
  const items = [];
  for (const i of cart.items) {
    if (!i.product) { changed = true; continue; }           // product was deleted by admin
    items.push({ _id: i._id, product: i.product, quantity: i.quantity, size: i.size, color: i.color,
      lineTotal: round2(i.product.price * i.quantity), available: i.product.isActive && i.product.stock >= i.quantity, stock: i.product.stock });
  }
  if (changed) { cart.items = cart.items.filter((i) => i.product); await cart.save(); }
  const mrpTotal = round2(items.reduce((s, i) => s + i.product.mrp * i.quantity, 0));
  const itemsTotal = round2(items.reduce((s, i) => s + i.lineTotal, 0));
  const std = (await getConfig()).options.find((o) => o.code === 'standard');
  const deliveryFee = !items.length ? 0 : (std && !(std.freeAbove > 0 && itemsTotal >= std.freeAbove) ? std.baseFee : 0);
  return { items, count: items.reduce((s, i) => s + i.quantity, 0), summary: { mrpTotal, discount: round2(mrpTotal - itemsTotal), itemsTotal, deliveryFee, total: round2(itemsTotal + deliveryFee), freeAbove: std ? std.freeAbove : 0 } };
}
exports.view = view;
exports.getCart = asyncHandler(async (req, res) => res.json({ success: true, ...(await view(req.user._id)) }));
exports.getCount = asyncHandler(async (req, res) => { const c = await Cart.findOne({ user: req.user._id }); res.json({ success: true, count: c ? countOf(c) : 0 }); });

async function addItem(userId, { productId, quantity = 1, size = '', color = '' }) {
  const qty = Number(quantity);
  if (!Number.isInteger(qty) || qty < 1) throw new ApiError(400, 'Invalid quantity.');
  const p = await Product.findById(oid(productId, 'Product not found'));
  if (!p || !p.isActive) throw new ApiError(404, 'This product is no longer available.');
  if (p.stock < 1) throw new ApiError(409, 'Sorry, this product is out of stock.');
  if (p.sizes.length && !p.sizes.includes(size)) throw new ApiError(400, 'Please select a size.');
  if (!p.sizes.length) size = '';
  if (p.colors.length) { if (!color) color = p.colors[0]; if (!p.colors.includes(color)) throw new ApiError(400, 'Invalid colour.'); } else color = '';
  const cart = await getOrCreate(userId);
  const line = cart.items.find((i) => String(i.product) === String(p._id) && i.size === size && i.color === color);
  const newQty = (line ? line.quantity : 0) + qty;
  if (newQty > p.stock) throw new ApiError(409, `Only ${p.stock} unit(s) available${line ? ` (you already have ${line.quantity} in your cart)` : ''}.`);
  if (newQty > MAX_QTY_PER_ITEM) throw new ApiError(400, `You can add at most ${MAX_QTY_PER_ITEM} units of one product.`);
  if (line) line.quantity = newQty; else cart.items.push({ product: p._id, quantity: qty, size, color });
  await cart.save();
  return countOf(cart);
}
exports.addItem = addItem;
exports.add = asyncHandler(async (req, res) => { const count = await addItem(req.user._id, req.body); res.json({ success: true, message: 'Added to cart.', count }); });

exports.updateQty = asyncHandler(async (req, res) => {
  const qty = Number(req.body.quantity);
  if (!Number.isInteger(qty) || qty < 1) throw new ApiError(400, 'Invalid quantity.');
  const cart = await getOrCreate(req.user._id);
  const line = cart.items.id(req.params.itemId);
  if (!line) throw new ApiError(404, 'Cart item not found.');
  const p = await Product.findById(line.product);
  if (!p || !p.isActive) throw new ApiError(404, 'This product is no longer available.');
  if (qty > p.stock) throw new ApiError(409, `Only ${p.stock} unit(s) available.`);
  if (qty > MAX_QTY_PER_ITEM) throw new ApiError(400, `You can add at most ${MAX_QTY_PER_ITEM} units of one product.`);
  line.quantity = qty; await cart.save();
  res.json({ success: true, ...(await view(req.user._id)) });
});
exports.removeItem = asyncHandler(async (req, res) => {
  const cart = await getOrCreate(req.user._id);
  const line = cart.items.id(req.params.itemId);
  if (!line) throw new ApiError(404, 'Cart item not found.');
  cart.items = cart.items.filter((i) => String(i._id) !== String(line._id)); await cart.save();
  res.json({ success: true, message: 'Item removed.', ...(await view(req.user._id)) });
});
exports.clear = asyncHandler(async (req, res) => { await Cart.updateOne({ user: req.user._id }, { $set: { items: [] } }); res.json({ success: true, message: 'Cart cleared.', ...(await view(req.user._id)) }); });
