# Razorpay payment setup (Test mode)

Test mode uses fake money – nothing is charged.

## 1. Get test keys
1. Sign up at https://razorpay.com and log in to the **Dashboard**.
2. Switch the toggle at the top to **Test Mode**.
3. *Account & Settings → API Keys → Generate Test Key*.
4. Copy **Key Id** (starts with `rzp_test_`) and **Key Secret** (shown once – save it).
5. Edit `backend/.env`:
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
   RAZORPAY_KEY_SECRET=your_test_secret
   ```
6. Restart the backend (`Ctrl+C`, then `npm start`). The start-up message must say *Payments (Razorpay): configured*.

**Never** put the secret in frontend files or on GitHub. Only the public Key Id is sent to the browser.

## 2. Make a test payment
Add a product to the cart → Checkout → choose **Pay online** → *Pay*. In the Razorpay window use Razorpay's test details (see https://razorpay.com/docs/payments/payments/test-card-details/ for the current list). Commonly used:
* Card: `4111 1111 1111 1111`, any future expiry, any 3-digit CVV, any name; use the test OTP shown on the page.
* UPI: `success@razorpay` (success) or `failure@razorpay` (failure).

After success you land on the order-confirmation page, and you can see the payment in *Admin → Payments* and the order in *Admin → Orders*.

## 3. What the server does (so you can explain it in interviews)
1. `POST /api/payments/create-order` – recalculates the amount from the database and creates the Razorpay order. A `payments` record (status *Pending*) keeps a snapshot of the cart.
2. Customer pays in Razorpay Checkout.
3. `POST /api/payments/verify` – verifies `HMAC_SHA256(order_id|payment_id, key_secret)`. Wrong signature → payment marked *Failed*, no order.
4. Valid → the order is created, stock reduced, cart cleared, payment marked *Successful*.
5. Verifying twice, or the webhook arriving at the same time, never creates a second order.
6. Closed window / failed payment → status *Failed* (a later successful retry still works).
7. Cancelled prepaid orders are refunded through Razorpay automatically; *Admin → Payments → Refund* is available for returns.
8. If the product sold out between payment and verification, the customer is refunded automatically.

## 4. Webhook (recommended)
The webhook protects you when a customer pays but closes the browser before returning to your site.
1. Razorpay Dashboard → *Account & Settings → Webhooks → Add*.
2. URL: `https://YOUR-PUBLIC-DOMAIN/api/payments/webhook`. On your own PC use a tunnel such as ngrok (`ngrok http 5000`) – localhost is not reachable by Razorpay.
3. Secret: invent a long text and put the same text in `.env` as `RAZORPAY_WEBHOOK_SECRET`.
4. Events: `payment.captured`, `payment.failed`, `refund.processed` (and `order.paid`).
5. Make sure *Settings → Payment Capture* is **Automatic**, otherwise payments stay "authorized".

## 5. Going live (production)
Razorpay requires KYC and business activation of your merchant account. After activation: generate **Live** keys (`rzp_live_…`), set them as environment variables on your host (never in Git), create a *live* webhook, and test with a small real payment. The code needs no change, but production payment processing is **not active** until you complete this – do not claim otherwise.
