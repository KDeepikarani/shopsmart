const mongoose = require('mongoose');
const ApiError = require('./ApiError');
const round2 = (n) => Math.round((Number(n) + Number.EPSILON) * 100) / 100;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const isoDate = (d) => new Date(d).toISOString().slice(0, 10);
const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slugify = (s) => String(s).toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const oid = (id, msg = 'Invalid ID') => { if (!mongoose.isValidObjectId(id)) throw new ApiError(400, msg); return id; };
const pageParams = (q, def = 12, max = 100) => {
  const page = Math.max(1, parseInt(q.page) || 1);
  const limit = Math.min(max, Math.max(1, parseInt(q.limit) || def));
  return { page, limit, skip: (page - 1) * limit };
};
// Ids of products whose stock is between 1 and their own low-stock limit (done in JS so it works on any MongoDB-compatible server)
const lowStockIds = async (Product) => (await Product.find({ stock: { $gt: 0 } }).select('stock lowStockThreshold')).filter((p) => p.stock <= p.lowStockThreshold).map((p) => p._id);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = { round2, addDays, isoDate, escapeRegex, slugify, oid, pageParams, sleep, lowStockIds };
