const mongoose = require('mongoose');
const { MOBILE_RE, PINCODE_RE, STATES } = require('../utils/constants');
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  label: { type: String, default: 'Home', maxlength: 20 },
  fullName: { type: String, required: [true, 'Full name is required'], trim: true, maxlength: 60 },
  mobile: { type: String, required: true, match: [MOBILE_RE, 'Enter a valid 10-digit mobile number'] },
  house: { type: String, required: [true, 'House / flat number is required'], trim: true, maxlength: 60 },
  street: { type: String, required: [true, 'Street is required'], trim: true, maxlength: 100 },
  area: { type: String, required: [true, 'Area is required'], trim: true, maxlength: 100 },
  city: { type: String, required: [true, 'City is required'], trim: true, maxlength: 60 },
  state: { type: String, required: true, enum: { values: STATES, message: 'Select a valid state' } },
  pincode: { type: String, required: true, match: [PINCODE_RE, 'Enter a valid 6-digit pincode'] },
  landmark: { type: String, default: '', maxlength: 100 },
  isDefault: { type: Boolean, default: false }
}, { timestamps: true });
module.exports = mongoose.model('Address', schema);
