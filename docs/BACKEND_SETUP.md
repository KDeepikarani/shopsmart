# Backend reference

## Scripts (run inside `backend/`)
| Command | What it does |
|---|---|
| `npm start` | start the API + website on `PORT` (default 5000) |
| `npm run dev` | same, restarts when you save a file |
| `npm run check-db` | proves the MongoDB connection and lists collection counts |
| `npm run seed` / `seed:reset` | load / reload the sample catalogue (never touches users or orders) |
| `npm run create-admin` | create or reset an admin account (interactive) |
| `npm run gen-secret` | print a random `JWT_SECRET` |

## Environment variables (`backend/.env`)
| Name | Required | Meaning |
|---|---|---|
| `MONGODB_URI` | yes | Atlas connection string |
| `MONGODB_DB` | no | database name, default `shopsmart` |
| `JWT_SECRET` | yes | 32+ random characters |
| `PORT`, `NODE_ENV` | no | `5000`, `development` / `production` |
| `CLIENT_ORIGINS` | no | comma-separated websites allowed by CORS |
| `APP_URL` | no | public site address used in reset e-mails |
| `COOKIE_SAMESITE`, `COOKIE_SECURE` | no | `lax`/`false` locally; `none`/`true` for cross-domain HTTPS |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | for online payment | see PAYMENT_SETUP |
| `CLOUDINARY_*` | optional | image hosting |
| `SMTP_*`, `MAIL_FROM` | optional | e-mail for password reset |

## Security features
bcrypt hashing · JWT in httpOnly cookie (separate customer/admin cookies) · role checks on the server · price & stock validated on the server · Razorpay & webhook signature verification · duplicate-order protection · input validation (express-validator), HTML stripping and NoSQL-injection sanitising · helmet headers + Content-Security-Policy · CORS allow-list · rate limiting (login, register, reset, payments) · generic error messages in production · secrets only in `.env`.
Because authentication uses cookies, keep `COOKIE_SAMESITE=lax` (or strict) unless you deliberately host the frontend on another domain.

## API overview  (`/api/...`)
**Auth:** `POST auth/register|login|logout|forgot-password|reset-password` · `GET auth/me` · `PUT auth/profile|password`
**Catalogue (public):** `GET products` (`search, category, minPrice, maxPrice, sort, page, limit, featured, trending, inStock`) · `GET products/:id` · `GET products/:id/related|reviews` · `GET categories` · `GET delivery/options` · `POST newsletter`
**Customer (login required):** `POST products/:id/reviews` · cart: `GET cart`, `GET cart/count`, `POST cart`, `PUT cart/items/:id`, `DELETE cart/items/:id`, `DELETE cart` · wishlist: `GET wishlist`, `GET wishlist/ids|count`, `POST wishlist`, `DELETE wishlist/:productId`, `POST wishlist/:productId/move-to-cart` · addresses: `GET|POST addresses`, `PUT|DELETE addresses/:id` · orders: `POST orders/preview`, `POST orders` (COD), `GET orders`, `GET orders/:orderId`, `GET orders/:orderId/tracking`, `POST orders/:orderId/cancel|return` · payments: `POST payments/create-order|verify|failed`, `GET payments/history` · `GET notifications`
**Razorpay → server:** `POST payments/webhook`
**Admin (`/api/admin`, admin cookie):** `auth/login|logout|me` · `dashboard` · products CRUD + `upload` · categories CRUD · `orders`, `orders/:id`, `PUT orders/:id/status`, `PUT orders/:id/shipment` · `shipments` · `payments`, `POST payments/:id/refund` · `users`, `users/:id`, `PATCH users/:id/status` · `inventory`, `inventory/logs`, `PATCH inventory/:id` · `reviews` · `GET|PUT settings`

All responses are JSON: `{ "success": true/false, "message": "...", ... }` with proper HTTP status codes (400 validation, 401 not logged in, 403 forbidden, 404, 409 conflict, 429 rate limit, 503 payment not configured).

### Testing with Postman
1. `POST http://localhost:5000/api/auth/login` with JSON `{"email":"...","password":"..."}` – Postman keeps the cookie automatically.
2. Then call e.g. `GET http://localhost:5000/api/cart`.
