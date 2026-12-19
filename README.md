# 🛍️ ShopSmart – Full-Stack E-Commerce Application

A complete online shopping website with a customer storefront and an admin panel.

**Stack:** HTML5 · CSS3 · Bootstrap 5 · Vanilla JavaScript (Fetch API) · Node.js · Express · MongoDB Atlas (Mongoose) · JWT · bcrypt · Razorpay · Cloudinary · Chart.js

## What it does
**Customers:** register / log in (JWT in an httpOnly cookie), forgot & reset password, browse, search, filter, sort, paginate, product details with gallery / sizes / colours / reviews, wishlist and cart with live counts (stored per customer in MongoDB), saved addresses, checkout with delivery options (Standard / Express / Scheduled), **Razorpay online payment** or Cash on Delivery, order history, cancel, return, order tracking timeline, profile, payment history.

**Admin:** separate login, dashboard with Chart.js charts, product / category / inventory management (image upload), orders (status updates), payments & refunds, customers (activate / deactivate), shipments (courier + tracking number + events), reviews, delivery-fee settings.

## ⚡ Quick start (details in `docs/HOW_TO_RUN.md`)
```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env   -> then edit .env
npm run gen-secret          # paste the output as JWT_SECRET in .env
npm run check-db            # proves MongoDB is connected
npm run seed                # 9 categories + 31 products
npm run create-admin        # your own admin e-mail & password
npm start
```
Open **http://localhost:5000** (store) and **http://localhost:5000/admin/login.html** (admin).
Express serves the frontend too, so you only run **one** command.

## Folder structure
```
ShopSmart/
├── backend/   config/ controllers/ middleware/ models/ routes/ services/ utils/ scripts/ server.js .env.example
├── frontend/  index.html  css/  js/  user/  admin/  assets/
├── docs/      HOW_TO_RUN · DATABASE_SETUP · BACKEND_SETUP · PAYMENT_SETUP · DELIVERY_SETUP ·
│              GITHUB_UPLOAD_GUIDE · DEPLOYMENT_GUIDE · TESTING_CHECKLIST · PROJECT_OVERVIEW · TECHNOLOGIES
└── README.md  .gitignore
```

## Honest notes (please read)
* **Payments:** Razorpay is fully integrated (server-side order creation, signature verification, webhook, refunds) but needs *your* Razorpay **Test** keys. Without keys, "Pay online" shows a clear message and Cash on Delivery still works – there is no fake payment success anywhere. Test payments are not real money.
* **Order tracking** is *admin-managed* (you enter courier + tracking number + status). It is **not** live GPS tracking; see `docs/DELIVERY_SETUP.md` for the courier-API integration point.
* **Product images** shipped in the seed data are generated illustrations (they always load, no internet needed). Upload real photos from *Admin → Products* (Cloudinary or local `backend/uploads`).
* What was automatically tested, and what you still must test yourself, is listed truthfully in `docs/TESTING_CHECKLIST.md`.

Author: KDeepikarani · GitHub: https://github.com/KDeepikarani
