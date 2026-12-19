const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

exports.newsletter = asyncHandler(async (req, res) => {
  const email = String(req.body.email).toLowerCase();
  if (!(await Notification.exists({ type: 'newsletter', email }))) await Notification.create({ type: 'newsletter', email, title: 'Newsletter subscription', message: email });
  res.json({ success: true, message: 'Thanks for subscribing!' });
});

const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const cloudOn = () => process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET;
// Saves uploaded product images to Cloudinary (if configured) or to backend/uploads
exports.uploadImages = asyncHandler(async (req, res) => {
  if (!req.files || !req.files.length) throw new ApiError(400, 'Please choose at least one image.');
  const urls = [];
  if (cloudOn()) {
    const cloudinary = require('cloudinary').v2;
    cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET });
    for (const f of req.files) {
      urls.push(await new Promise((resolve, reject) => cloudinary.uploader.upload_stream({ folder: 'shopsmart/products' }, (e, r) => (e ? reject(e) : resolve(r.secure_url))).end(f.buffer)));
    }
  } else {
    const dir = path.join(__dirname, '..', 'uploads'); fs.mkdirSync(dir, { recursive: true });
    for (const f of req.files) {
      const name = crypto.randomBytes(12).toString('hex') + EXT[f.mimetype];
      fs.writeFileSync(path.join(dir, name), f.buffer);
      urls.push(`${req.protocol}://${req.get('host')}/uploads/${name}`);
    }
  }
  res.json({ success: true, urls, storage: cloudOn() ? 'cloudinary' : 'local' });
});
exports.EXT = EXT;
