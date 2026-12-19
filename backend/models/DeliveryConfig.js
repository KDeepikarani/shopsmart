const mongoose = require('mongoose');
const optionSchema = new mongoose.Schema({
  code: { type: String, required: true, enum: ['standard', 'express', 'scheduled'] },
  label: { type: String, required: true },
  description: { type: String, default: '' },
  baseFee: { type: Number, required: true, min: 0 },
  freeAbove: { type: Number, default: 0, min: 0 },   // 0 = never free
  minDays: { type: Number, required: true, min: 0 },
  maxDays: { type: Number, required: true, min: 0 },
  enabled: { type: Boolean, default: true },
  slots: { type: [String], default: [] }
}, { _id: false });

const schema = new mongoose.Schema({
  key: { type: String, default: 'default', unique: true },
  options: { type: [optionSchema], default: () => ([
    { code: 'standard', label: 'Standard Delivery', description: 'Free on orders above Rs.499', baseFee: 49, freeAbove: 499, minDays: 4, maxDays: 6, enabled: true, slots: [] },
    { code: 'express', label: 'Express Delivery', description: 'Fast delivery to your door', baseFee: 99, freeAbove: 0, minDays: 1, maxDays: 2, enabled: true, slots: [] },
    { code: 'scheduled', label: 'Scheduled Delivery', description: 'Pick the day and time slot', baseFee: 79, freeAbove: 0, minDays: 3, maxDays: 10, enabled: true, slots: ['9 AM - 1 PM', '1 PM - 5 PM', '5 PM - 9 PM'] }
  ]) },
  taxPercent: { type: Number, default: 18, min: 0, max: 50 },       // GST already included in product prices
  codEnabled: { type: Boolean, default: true },
  codMaxAmount: { type: Number, default: 50000, min: 0 }
}, { timestamps: true });
module.exports = mongoose.model('DeliveryConfig', schema);
