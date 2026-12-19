// ---------------------------------------------------------------------------
// COURIER INTEGRATION POINT
// Live courier tracking needs an account with a courier aggregator (for example
// Shiprocket, Delhivery or Shippo). Without credentials this app uses the
// admin-managed shipment system (Admin -> Shipments), which is NOT live GPS tracking.
// To integrate later: implement fetchTracking() below and call it from
// controllers/orderController.js (getTracking). See docs/DELIVERY_SETUP.md.
// ---------------------------------------------------------------------------
const isConfigured = () => false;
async function fetchTracking(/* courier, trackingNumber */) {
  throw new Error('No courier API is configured.');
}
module.exports = { isConfigured, fetchTracking };
