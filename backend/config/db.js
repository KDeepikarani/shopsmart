const mongoose = require('mongoose');

// Connects to MongoDB (Atlas). The server refuses to start if this fails,
// so you always know immediately whether the database is connected.
module.exports = async function connectDB() {
  mongoose.set('strictQuery', true);
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      dbName: process.env.MONGODB_DB || 'shopsmart',
      serverSelectionTimeoutMS: 15000
    });
    console.log(`✅ MongoDB connected  ->  host: ${conn.connection.host} | database: ${conn.connection.name}`);
    mongoose.connection.on('disconnected', () => console.warn('⚠️  MongoDB disconnected'));
    mongoose.connection.on('reconnected', () => console.log('✅ MongoDB reconnected'));
  } catch (err) {
    console.error('\n❌ Could not connect to MongoDB:', err.message);
    const m = err.message || '';
    if (/bad auth|authentication failed/i.test(m)) console.error('   -> Wrong database username or password in MONGODB_URI (backend/.env).');
    else if (/ENOTFOUND|querySrv|EAI_AGAIN/i.test(m)) console.error('   -> The cluster address is wrong, or you have no internet connection. Re-copy the connection string from Atlas.');
    else if (/ECONNREFUSED/.test(m) && /127\.0\.0\.1|localhost/.test(process.env.MONGODB_URI)) console.error('   -> No MongoDB server is running on this computer. Use your MongoDB Atlas connection string instead (docs/DATABASE_SETUP.md).');
    else if (/timed out|ECONNREFUSED|whitelist|Server selection/i.test(m)) console.error('   -> Atlas is blocking you. In Atlas open "Network Access" and add your current IP address (or 0.0.0.0/0 for learning).');
    else if (/Invalid scheme|Invalid connection string/i.test(m)) console.error('   -> MONGODB_URI looks wrong. It must start with mongodb+srv:// or mongodb://');
    console.error('   See docs/DATABASE_SETUP.md and docs/HOW_TO_RUN.md (Troubleshooting).\n');
    process.exit(1);
  }
};
