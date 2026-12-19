# Deployment guide

Keep **three environments** clearly separate:
| | Local development | Test payments (staging) | Production |
|---|---|---|---|
| Database | Atlas dev DB | separate Atlas DB | production Atlas DB |
| Razorpay | `rzp_test_` keys | `rzp_test_` keys | `rzp_live_` keys (after KYC) |
| `NODE_ENV` | development | production | production |
Never reuse secrets between environments, and never commit them.

## Option A (recommended): one service on Render – backend + frontend together
Because Express serves the `frontend` folder, a single deployment is enough.
1. Push the project to GitHub (see `GITHUB_UPLOAD_GUIDE.md`).
2. **MongoDB Atlas:** *Network Access* → allow `0.0.0.0/0` (Render's IPs change) and use a strong database password. Consider a separate production database user.
3. **Render** (https://render.com) → *New → Web Service* → connect the GitHub repo.
   * Root Directory: `backend`
   * Build Command: `npm install`
   * Start Command: `npm start`
   * Instance: Free is fine for a portfolio (it sleeps when idle – first request is slow).
4. **Environment variables** (Render → Environment):
   ```
   NODE_ENV=production
   MONGODB_URI=...            MONGODB_DB=shopsmart
   JWT_SECRET=...             (run npm run gen-secret)
   CLIENT_ORIGINS=https://YOUR-APP.onrender.com
   APP_URL=https://YOUR-APP.onrender.com
   COOKIE_SECURE=true         COOKIE_SAMESITE=lax
   RAZORPAY_KEY_ID=...        RAZORPAY_KEY_SECRET=...     RAZORPAY_WEBHOOK_SECRET=...
   CLOUDINARY_CLOUD_NAME=...  CLOUDINARY_API_KEY=...      CLOUDINARY_API_SECRET=...
   ```
5. **Cloudinary (required in production):** Render's disk is wiped on every deploy, so uploaded product images must be on Cloudinary (https://cloudinary.com → Dashboard → copy cloud name, API key, API secret).
6. **Seed data & admin:** in Render → *Shell* (or locally with the production `MONGODB_URI` in `.env`) run `npm run seed` and `npm run create-admin`.
7. **Webhook:** Razorpay Dashboard → Webhooks → `https://YOUR-APP.onrender.com/api/payments/webhook` with the same secret as `RAZORPAY_WEBHOOK_SECRET`.
8. **Verify:** open `https://YOUR-APP.onrender.com/api/health` (database *connected*), register, add to cart, place a COD order, make a **test** payment, log in to `/admin/login.html`.

## Option B: frontend on Vercel/Netlify + backend on Render
1. Deploy the backend on Render as above, but also set:
   `CLIENT_ORIGINS=https://YOUR-SITE.vercel.app`, `COOKIE_SAMESITE=none`, `COOKIE_SECURE=true`.
2. Edit `frontend/js/config.js`: `window.SHOPSMART_API_URL = 'https://YOUR-API.onrender.com';` and commit.
3. **Vercel:** *Add New → Project* → import repo → *Root Directory:* `frontend` → Framework: *Other* → Deploy. **Netlify:** *Add new site → Import from Git* → publish directory `frontend`, no build command.
4. ⚠️ The login cookie then belongs to a *different site* than the page. Safari and some privacy settings block such cookies, so logins may fail for some visitors. Option A avoids this problem.
5. Product images saved on the backend are served from the backend URL (absolute links are stored), so they work from the separate frontend.

## Going live with real payments
Complete Razorpay KYC → generate Live keys → put them in the production environment variables → create the live webhook → do a small real transaction and refund it. Until then the store must stay in test mode.

## Verify deployment checklist
`/api/health` OK · site loads · images load · register/login · cart & wishlist persist after refresh · order saved (check Atlas) · payment test OK · admin login works · HTTPS padlock shown.

## Troubleshooting
* *CORS error:* `CLIENT_ORIGINS` must exactly match the browser address (including `https://`, no trailing slash). Redeploy after changing.
* *Login works but you are logged out on the next page (Option B):* cookies blocked – use Option A or custom domains under the same parent domain.
* *Mongo error on Render:* Atlas Network Access, password encoding.
* *Images vanish after redeploy:* configure Cloudinary.
* *Webhook 400:* secret mismatch.
* *Free instance slow:* it spins down after inactivity.
