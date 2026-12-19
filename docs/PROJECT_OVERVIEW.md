# Project overview

ShopSmart is a 3-layer web application.

```
Browser (HTML/CSS/JS, Bootstrap 5)
   │  Fetch API (JSON, cookies)
   ▼
Express REST API  (backend/)  ── JWT auth, validation, business rules, Razorpay
   │  Mongoose
   ▼
MongoDB Atlas  (users, products, carts, orders, payments …)
```

## How the important flows work
**Register / login** – the browser posts to `/api/auth/register`. The server validates, hashes the password with bcrypt and stores the user in the `users` collection. Login checks the hash and sets an **httpOnly cookie** containing a JWT. Customers and admins use *different cookies*, and the role is re-checked on the server for every protected route.

**Wishlist & cart** – each customer has exactly one document in `wishlists` and one in `carts`. Buttons call the API; the navbar counts are read from the API (`/cart/count`, `/wishlist/ids`). The cart count is the *total quantity* (2 + 3 items = 5).

**Checkout & price safety** – the browser only sends product IDs, quantities, an address ID and a delivery option. The server looks up real prices and stock, calculates delivery and the total, and ignores any price the browser claims.

**Online payment** – (1) server creates a Razorpay order for the server-calculated amount; (2) customer pays in the Razorpay window; (3) browser sends back `order_id / payment_id / signature`; (4) server verifies the HMAC signature; (5) *only now* the order is created and stock reduced. A webhook does the same if the customer closes the browser after paying. Locks and unique keys prevent duplicate orders; if the item sold out meanwhile the payment is refunded automatically.

**Stock safety** – stock is reduced with an atomic "only if enough stock" update and rolled back if any later step fails, so two buyers can never get the last unit and stock never goes negative.

**Order tracking** – each order has a status history and a `shipments` record. The admin changes status / adds the courier and tracking number; the customer's tracking page reads exactly that.

## Roles
| Role | Can | Cannot |
|---|---|---|
| Guest | browse, search, view products | cart, wishlist, checkout |
| Customer | everything about *their own* cart/wishlist/orders/profile | see other customers' data, admin APIs |
| Admin | everything in `/api/admin/*` | use customer cart/orders with the admin session |
