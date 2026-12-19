# Technologies used and why

| Area | Technology | Why |
|---|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5, Bootstrap Icons | responsive layout & icons |
| Frontend logic | Vanilla JavaScript + Fetch API | no framework needed; easy to read |
| Charts | Chart.js (CDN) | admin dashboard |
| Backend | Node.js, Express 4 | REST API + serves the frontend |
| Database | MongoDB Atlas + Mongoose 8 | schemas, validation, indexes |
| Auth | jsonwebtoken, **bcryptjs**, cookie-parser | JWT in httpOnly cookie, hashed passwords |
| Security | helmet, cors, express-rate-limit, express-validator, express-mongo-sanitize | headers/CSP, CORS allow-list, brute-force limits, validation, NoSQL-injection protection |
| Payments | Razorpay Node SDK + Razorpay Checkout.js | UPI / cards / net banking |
| Images | Cloudinary (optional) + multer | uploads; falls back to `backend/uploads` |
| E-mail | nodemailer (optional) | password-reset e-mails |
| Tools | VS Code, Node.js/npm, Postman, Git/GitHub | development |

**Why `bcryptjs` instead of `bcrypt`?** They produce the same bcrypt hashes. `bcrypt` needs native compilation which often fails on beginners' Windows PCs; `bcryptjs` is pure JavaScript and installs everywhere.

**Why does Express also serve the frontend?** One command, one port, and no CORS/cookie problems while learning. You can still host the frontend separately (see `DEPLOYMENT_GUIDE.md`).

**Browser storage:** LocalStorage is *not* used for users, carts, wishlists, orders or payments. Only `sessionStorage` holds a temporary "Buy Now" product while you move to checkout.
