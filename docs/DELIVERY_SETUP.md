# Delivery, shipments and tracking

## Delivery options at checkout
Customers choose **Standard**, **Express** or **Scheduled** delivery. Fees and dates come from the `deliveryconfigs` collection, not from the browser:
* *Standard* – fee ₹49, free above ₹499, 4–6 days (defaults)
* *Express* – ₹99, 1–2 days
* *Scheduled* – ₹79, customer picks a date (3–10 days ahead) and a time slot

Estimated dates are calculated as *today + maximum days* – there are no random dates.
**Admin → Settings** lets you change fee, "free above" amount, days, time slots, enable/disable each option, the GST % shown in the summary, and the Cash-on-Delivery limit.

The address must be complete: 10-digit mobile, 6-digit pincode (not starting with 0), city (letters only) and a valid state.

## Admin-managed shipments (works out of the box)
1. *Admin → Orders*: confirm the order → Processing → Packed.
2. *Admin → Shipments → Update*: choose the delivery partner, type the **tracking number you received from the courier**, set the estimated delivery date, set status (Shipped / Out for Delivery / Delivered), add a note and location.
3. The customer's **Track order** page shows the timeline, courier, tracking number and every event with date and time.

This is **manual tracking**, shown honestly to customers ("not live GPS tracking"). Cash-on-Delivery orders become *Payment: Successful* when you mark them *Delivered*.

## Cancellation / returns / stock
* Customers can cancel while the order is Pending, Confirmed, Processing or Packed. Stock is restored; paid orders are refunded via Razorpay.
* Delivered orders can be returned within the product's return window (default 7 days). Admin marks *Returned* (stock restored) and then *Refunded*.

## Adding live courier tracking later
You need an account with a courier or aggregator that offers an API (for example Shiprocket, Delhivery, Shippo). Then:
1. Add the API credentials to `.env`.
2. Implement `fetchTracking()` and `isConfigured()` in `backend/services/courier.js` (call the provider with the saved `courier` + `trackingNumber`, map its scan events to `{status, note, location, at}`).
3. In `orderController.tracking`, if `courier.isConfigured()`, fetch events and save them into the shipment (set `source: 'courier-api'`).
Until you do this, the app never claims live tracking.
