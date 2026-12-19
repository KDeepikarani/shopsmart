// Proves that MongoDB is really connected: pings, writes, reads and deletes a test record,
// then shows how many documents each ShopSmart collection holds.  Run: npm run check-db
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const mongoose = require('mongoose');
const connectDB = require('../config/db');
(async () => {
  if (!process.env.MONGODB_URI) { console.error('❌ MONGODB_URI is missing in backend/.env'); process.exit(1); }
  await connectDB();
  const db = mongoose.connection.db;
  await db.admin().ping();
  console.log('✅ Ping OK');
  const col = db.collection('_connection_test');
  const { insertedId } = await col.insertOne({ note: 'ShopSmart connection test', at: new Date() });
  const found = await col.findOne({ _id: insertedId });
  await col.deleteOne({ _id: insertedId });
  console.log(found ? '✅ Write / read / delete test passed' : '❌ Read-back failed');
  const models = ['User', 'Category', 'Product', 'Cart', 'Wishlist', 'Address', 'Order', 'Payment', 'Review', 'Shipment', 'Notification', 'DeliveryConfig', 'InventoryLog'];
  console.log('\nDocuments per collection:');
  for (const m of models) console.log(`  ${m.padEnd(15)} ${await require('../models/' + m).countDocuments()}`);
  const admins = await require('../models/User').countDocuments({ role: 'admin' });
  console.log(admins ? `\n✅ ${admins} admin account(s) exist.` : '\nℹ️  No admin yet. Run: npm run create-admin');
  await mongoose.disconnect();
})().catch((e) => { console.error('❌', e.message); process.exit(1); });
