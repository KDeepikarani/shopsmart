const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { oid } = require('../utils/helpers');
const FIELDS = ['label', 'fullName', 'mobile', 'house', 'street', 'area', 'city', 'state', 'pincode', 'landmark'];
const pick = (b) => Object.fromEntries(FIELDS.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));

exports.list = asyncHandler(async (req, res) => res.json({ success: true, addresses: await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 }) }));
exports.create = asyncHandler(async (req, res) => {
  const n = await Address.countDocuments({ user: req.user._id });
  if (n >= 10) throw new ApiError(400, 'You can save up to 10 addresses.');
  const a = await Address.create({ ...pick(req.body), user: req.user._id, isDefault: n === 0 || !!req.body.isDefault });
  if (a.isDefault) await Address.updateMany({ user: req.user._id, _id: { $ne: a._id } }, { isDefault: false });
  res.status(201).json({ success: true, message: 'Address saved.', address: a });
});
exports.update = asyncHandler(async (req, res) => {
  const a = await Address.findOne({ _id: oid(req.params.id, 'Address not found'), user: req.user._id });
  if (!a) throw new ApiError(404, 'Address not found.');
  a.set(pick(req.body)); if (req.body.isDefault) a.isDefault = true;
  await a.save();
  if (a.isDefault) await Address.updateMany({ user: req.user._id, _id: { $ne: a._id } }, { isDefault: false });
  res.json({ success: true, message: 'Address updated.', address: a });
});
exports.remove = asyncHandler(async (req, res) => {
  const a = await Address.findOneAndDelete({ _id: oid(req.params.id, 'Address not found'), user: req.user._id });
  if (!a) throw new ApiError(404, 'Address not found.');
  if (a.isDefault) { const next = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 }); if (next) { next.isDefault = true; await next.save(); } }
  res.json({ success: true, message: 'Address deleted.' });
});
