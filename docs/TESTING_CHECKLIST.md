# Testing checklist (honest status)

Legend: ✅ tested automatically before delivery · 🔲 **you must test this yourself** (needs your accounts, a real browser or real services) · ➖ not applicable

## How it was tested
The ZIP was extracted into a clean folder, `npm install` was run from scratch, and three automated suites were run against that copy, with a MongoDB-compatible database (FerretDB, speaks the same wire protocol as MongoDB) on a laptop-like Linux sandbox:
* **API suite – 136 checks, all passed** (real HTTP calls: register → login → shop → order → admin → tracking).
* **Payment suite – 16 checks, all passed.** Razorpay was **simulated** (fake keys + correctly computed HMAC signatures). This proves *our* verification, webhook, duplicate-protection and refund-on-sold-out logic – it does **not** prove a live conversation with Razorpay's servers.
* **UI suite – 60 checks, all passed, 0 JavaScript runtime errors.** The real page scripts were run in a simulated browser (jsdom) against the running server: signup/login forms, home, search, filters, load-more, product page, wishlist and cart icons, cart page, checkout, orders, tracking, profile and all admin pages.

**Not done by me:** testing against *your* MongoDB Atlas cluster, a real browser (Chrome) visual/responsive check on phones, a real Razorpay Test-mode payment, Cloudinary, SMTP e-mail, and deployment. Those depend on your accounts – please tick them below.

## A. Customer functions
| # | Test | Status |
|---|---|---|
| 1 | Register (validation, duplicate e-mail, weak password, bad mobile, terms, role cannot be forced to admin) | ✅ |
| 2 | Login / wrong password / deactivated account / logout / session cookie | ✅ |
| 3 | User saved in MongoDB with hashed password | ✅ (API suite) · 🔲 look in Atlas → `users` |
| 4 | Browse, search, category filter, price range, sort (price, rating), pagination, Load more | ✅ |
| 5 | Product details (specs, gallery, related, quantity, size required) | ✅ |
| 6 | Wishlist add / duplicate / remove / count / persists after logout / move to cart | ✅ |
| 7 | Cart add / merge / +/- / remove / clear / total-quantity count / persists | ✅ |
| 8 | Address add / edit / delete / validation (pincode, mobile, state) | ✅ |
| 9 | Delivery options + fees + scheduled date/slot validation | ✅ |
| 10 | Checkout totals calculated on the server (browser price ignored) | ✅ |
| 11 | Cash on Delivery order, stock reduced, cart cleared, double-submit creates one order | ✅ |
| 12 | Cancel order → stock restored; shipped orders cannot be cancelled | ✅ |
| 13 | Return request after delivery → Returned (stock restored) → Refunded | ✅ |
| 14 | Order history, order details, tracking timeline & shipment info | ✅ |
| 15 | Verified-purchase reviews, duplicate review blocked, rating recalculated | ✅ |
| 16 | Profile edit, change password, forgot password request | ✅ (reset link printed in terminal / e-mail 🔲) |
| 17 | **Razorpay Test-mode payment in the real Razorpay window** | 🔲 |
| 18 | Razorpay webhook from Razorpay's servers (needs public URL) | 🔲 |
| 19 | Responsive layout on phone / tablet (Chrome DevTools device mode, real phone) | 🔲 |

## B. Admin functions
| # | Test | Status |
|---|---|---|
| 1 | Admin login; customers cannot use admin login/APIs; admin session cannot use customer cart | ✅ |
| 2 | Dashboard numbers & recent lists from DB | ✅ · 🔲 check charts visually (Chart.js loads from CDN) |
| 3 | Add / edit / disable / delete product (price > MRP and negative stock rejected), visible to customers immediately | ✅ |
| 4 | Image upload (local `backend/uploads`) | 🔲 · Cloudinary 🔲 |
| 5 | Category add / edit / delete (blocked if it still has products) | ✅ |
| 6 | Orders: search, filter, status updates (backwards moves rejected) | ✅ |
| 7 | Shipments: courier, tracking number, ETA, events → visible on customer tracking page | ✅ |
| 8 | Payments list / refund of Razorpay payments | ✅ simulated · 🔲 real refund |
| 9 | Customers: search, details, activate / deactivate | ✅ |
| 10 | Inventory: low / out of stock lists, update stock (negative blocked), change log | ✅ |
| 11 | Reviews list / delete; Settings (delivery fees) save and appear at checkout | ✅ |

## C. Security / multi-user
| Test | Status |
|---|---|
| User A cannot read/modify User B's cart, addresses, orders, tracking, cancel | ✅ |
| Wishlist is separate per customer | ✅ |
| Guests get 401 on customer APIs; customers get 401 on admin APIs | ✅ |
| NoSQL-injection login attempt rejected | ✅ |
| Forged payment signature rejected and creates no order | ✅ (simulated) |
| Paying twice / verify + webhook racing creates exactly one order | ✅ (simulated) |
| Paid item sold out meanwhile → no order, automatic refund path, stock never negative | ✅ (simulated) |
| Secrets not in frontend; `.env` excluded by `.gitignore` | ✅ |

## D. Things to check on your computer (tick them off)
- [ ] `npm run check-db` succeeds with **your Atlas** connection string
- [ ] Register a customer and see the document in Atlas → `users`
- [ ] Add products to wishlist/cart; refresh; log out and in – still there
- [ ] Complete a Razorpay **test** payment; see it in Admin → Payments
- [ ] Update an order to Shipped with a tracking number; open the customer's Track page
- [ ] Open the site on a phone-sized window (Chrome → F12 → device toolbar)
- [ ] Upload a product image from the admin panel

## Known notes
* `npm audit` reports an advisory in the MongoDB driver that only affects **OIDC-based** MongoDB authentication. This project uses normal username/password, so it is not exposed. Do not run `npm audit fix --force` blindly (it jumps to a major Mongoose version that was not tested here).
* Seed product pictures are generated illustrations; upload real photos for a portfolio demo.
* Stock changes use atomic conditional updates with rollback rather than multi-document transactions.
* Live courier tracking is not connected (admin-managed tracking, clearly labelled to customers).
