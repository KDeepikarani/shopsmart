// Loads the starting catalogue (9 categories + 31 products) into MongoDB.
//   npm run seed          -> only if the catalogue is empty
//   npm run seed:reset    -> deletes ALL products & categories first, then re-adds them
//                            (customers, orders and admins are NEVER touched)
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Category = require('../models/Category');
const Product = require('../models/Product');
const DeliveryConfig = require('../models/DeliveryConfig');
const { CATEGORIES, PRODUCTS } = require('./data');

(async () => {
  if (!process.env.MONGODB_URI) { console.error('MONGODB_URI is missing in backend/.env'); process.exit(1); }
  await connectDB();
  if (process.argv.includes('--reset')) { await Product.deleteMany({}); await Category.deleteMany({}); console.log('Old products and categories removed.'); }
  const existing = await Product.countDocuments();
  if (existing > 0) { console.log(`The database already has ${existing} products - nothing added. (Use "npm run seed:reset" to start over.)`); }
  else {
    const map = {};
    for (const c of CATEGORIES) {
      const doc = await Category.findOneAndUpdate({ slug: c.slug }, { name: c.name, slug: c.slug, icon: c.icon, description: c.description, isActive: true }, { upsert: true, new: true, setDefaultsOnInsert: true });
      map[c.name] = doc._id;
    }
    for (const p of PRODUCTS) {
      await Product.create({ name: p.name, description: p.description, category: map[p.category], brand: p.brand, mrp: p.mrp, price: p.price, stock: p.stock, rating: p.rating, numReviews: p.numReviews, sold: p.sold,
        isFeatured: p.isFeatured, isTrending: p.isTrending, colors: p.colors, sizes: p.sizes, specifications: p.specifications, tags: p.tags, returnDays: p.returnDays, returnPolicy: p.returnPolicy, sellerName: p.sellerName,
        images: [1, 2, 3].map((i) => `/assets/products/${p.slug}-${i}.svg`) });
    }
    console.log(`✅ Added ${CATEGORIES.length} categories and ${PRODUCTS.length} products.`);
  }
  if (!(await DeliveryConfig.findOne({ key: 'default' }))) { await DeliveryConfig.create({ key: 'default' }); console.log('✅ Default delivery options created.'); }
  console.log('Seed finished. Next: create your admin account with  npm run create-admin');
  await mongoose.disconnect();
})().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
