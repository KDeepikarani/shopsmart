# MongoDB Atlas setup (free)

1. Go to https://www.mongodb.com/cloud/atlas/register and sign up (Google sign-in is fine).
2. **Create a cluster:** choose **M0 (Free)**, any provider/region near you (e.g. Mumbai), click **Create**.
3. **Create a database user:** *Security → Database Access → Add New Database User* → *Password* authentication. Pick a username and a password (use letters and numbers only to avoid URL-encoding problems). Role: **Read and write to any database**. Save the password somewhere safe.
4. **Allow network access:** *Security → Network Access → Add IP Address*.
   * For learning: **Allow access from anywhere** (`0.0.0.0/0`).
   * Safer: **Add Current IP Address**. If your internet provider changes your IP, add it again. For deployment, see `DEPLOYMENT_GUIDE.md`.
5. **Get the connection string:** *Database → Connect → Drivers → Node.js* → copy the string:
   `mongodb+srv://USER:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority`
   Replace `<password>` with your real password (remove the `< >`).
   If the password contains `@ : / ? # %`, URL-encode it (`@` → `%40`).
6. Put it in `backend/.env`:
   ```
   MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
   MONGODB_DB=shopsmart
   ```
   The database named `shopsmart` is created automatically the first time data is written.
7. **Test it:** in the `backend` folder run `npm run check-db`. You should see *Ping OK* and *Write / read / delete test passed*. The server (`npm start`) also refuses to start unless MongoDB connects, and `http://localhost:5000/api/health` shows `"database":"connected"`.
8. **See your data:** Atlas → *Database → Browse Collections → shopsmart*. After you register on the website you will find your user in the **users** collection (the password is a bcrypt hash).

## Collections
| Collection | Purpose |
|---|---|
| users | customers **and** admins (`role` field), hashed passwords |
| categories | product categories |
| products | catalogue: prices, stock, images, specs, ratings |
| carts | one per customer: product, quantity, size, colour |
| wishlists | one per customer: list of product IDs |
| addresses | saved delivery addresses |
| orders | placed orders with price / address / product snapshots and status history |
| payments | Razorpay & COD payment records, transaction IDs, refunds |
| reviews | verified-purchase reviews (one per purchase) |
| shipments | courier, tracking number, tracking events |
| notifications | order notifications and newsletter sign-ups |
| deliveryconfigs | delivery options, fees, GST %, COD limit (editable in Admin → Settings) |
| inventorylogs | every stock change (orders, cancellations, admin edits) |

Indexes: unique e-mail; unique cart / wishlist per user; unique `orderId`; unique Razorpay order id; unique review per user + product + order; indexes on category, price, status and user.

> Transactions: stock changes use atomic "decrement only if enough stock" updates with rollback, which keeps data consistent on every MongoDB deployment (including Atlas free tier). Multi-document transactions can be added later if you move to a replica-set-only design.
