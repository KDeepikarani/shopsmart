# How to run ShopSmart – step by step (for beginners)

Take your time. Every step has an exact command. Commands are typed in the **VS Code terminal** (menu *Terminal → New Terminal*).

---
## PART 1 – Install the tools
1. **Node.js**: download the **LTS** version from https://nodejs.org and install it (keep the defaults, tick "Add to PATH" if asked).
2. **Check it** – open a *new* terminal and type:
   ```
   node -v
   npm -v
   ```
   Both must print a version number (Node 18 or newer, e.g. `v20.11.0`). If you see "not recognized", restart your PC and try again.
3. **VS Code**: download from https://code.visualstudio.com and install.
4. **Extensions** (left bar → Extensions icon): install *Live Server*, *MongoDB for VS Code* (optional), *Prettier* (optional). VS Code will also suggest them when you open the project.
5. **Download and extract the ZIP** `ShopSmart_FullStack_Ecommerce_Project.zip` (right-click → *Extract All* on Windows). You get a folder called `ShopSmart`.
6. **Open the folder in VS Code:** *File → Open Folder…* → choose `ShopSmart` (the folder that contains `backend` and `frontend`).

## PART 2 – MongoDB Atlas (database)
Follow `docs/DATABASE_SETUP.md` (about 10 minutes). At the end you must have a connection string like
`mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/?retryWrites=true&w=majority`.
Do not skip "Network Access" – it is the #1 reason for connection errors.

## PART 3 – Backend setup
Open the terminal in VS Code and type each line, pressing Enter:

```
cd backend
npm install
```
(`npm install` downloads the libraries into `node_modules` – wait until it finishes, 1–2 minutes.)

**Create your settings file** (`.env`):
* Windows (Command Prompt/PowerShell): `copy .env.example .env`
* Mac/Linux: `cp .env.example .env`

Open `backend/.env` in VS Code and fill in:
1. `MONGODB_URI=` → paste your Atlas connection string (with your real password).
2. `JWT_SECRET=` → in the terminal run `npm run gen-secret`, copy the long text it prints and paste it after `JWT_SECRET=`.
3. Leave Razorpay / Cloudinary / SMTP empty for now (you can add them later). Save the file (`Ctrl+S`).

**Test the database connection:**
```
npm run check-db
```
You should see `✅ MongoDB connected`, `✅ Ping OK`, `✅ Write / read / delete test passed`. If not, see *Troubleshooting* below.

**Load the sample products (9 categories, 31 products):**
```
npm run seed
```

**Create your admin account** (you choose your own e-mail and password – nothing is hard-coded):
```
npm run create-admin
```
Type the name, e-mail, mobile and a password (8+ characters with upper-case, lower-case and a number; typing is hidden). 

**Start the server:**
```
npm start
```
You should see:
```
✅ MongoDB connected  ->  host: ... | database: shopsmart
🚀 ShopSmart is running:  http://localhost:5000
```
**Verify:** open http://localhost:5000/api/health in Chrome – it must show `"database":"connected"`.
Keep this terminal open while you use the site. Stop the server with `Ctrl+C`. For auto-restart while editing code use `npm run dev`.

## PART 4 – Open the website (frontend)
The backend already serves the website, so simply open **http://localhost:5000** in Chrome. That's it!

*Optional – VS Code Live Server:* right-click `frontend/index.html` → *Open with Live Server* (it opens on port 5500). The frontend then talks to the backend at `http://localhost:5000`, so **the backend must still be running in its own terminal**. Live Server only serves the HTML/CSS/JS files; it cannot store users, carts or orders – only the Express backend + MongoDB can. Use `localhost` consistently (do not mix `127.0.0.1` and `localhost`).

## PART 5 – Using the application

### As a customer
1. **Register:** click *Login → Create an account*. Fill the form (name, e-mail, 10-digit mobile, strong password, accept terms) → *Create account*. Then log in.
2. **Check MongoDB:** Atlas → *Browse Collections → shopsmart → users*: your user is there (password hashed).
3. **Browse & search:** use the search bar, the category strip, filters, sorting, pagination and *Load more*.
4. **Wishlist:** click the ♥ on a card. The number beside the heart in the top bar changes. Open it from the heart icon. Log out and back in – it is still there.
5. **Cart:** click *Add to Cart* (for shoes/clothes choose a size on the product page). Use + / − on the cart page. The cart number is the total quantity.
6. **Checkout:** *Proceed to Checkout* → *Add new address* → choose a delivery option → choose payment → *Place Order*.
   * **Cash on Delivery** works immediately.
   * **Pay online** needs Razorpay test keys – follow `docs/PAYMENT_SETUP.md`.
7. **Orders & tracking:** *Account icon → My Orders* → *Track order* shows the timeline. You can cancel an order while it is not yet shipped.
8. **Profile:** edit name/mobile, manage addresses, see payment history, change password, log out.

### As the admin
1. Open http://localhost:5000/admin/login.html and log in with the account you made using `npm run create-admin`.
2. **Dashboard:** live numbers and charts.
3. **Products → Add product:** fill the form, upload images (or paste image URLs), *Save*. It appears on the store immediately. Edit / delete / disable listings from the same table.
4. **Categories**, **Inventory** (update stock, see low-stock alerts and the change log), **Customers** (activate / deactivate), **Payments** (refund), **Reviews**, **Settings** (delivery fees).
5. **Update delivery status:** *Orders → Manage* to change status, or *Shipments → Update* to set courier, tracking number, ETA and add a tracking event. Open the customer's *Track order* page to see it.
6. Log out with the sidebar *Logout*.

---
## Troubleshooting
| Problem | What it means / fix |
|---|---|
| **MongoDB connection error** (`Could not connect`) | Check `MONGODB_URI` in `backend/.env`: password correct (no `< >`), special characters URL-encoded. In Atlas → *Network Access* add your current IP (or `0.0.0.0/0`). Cluster must not be paused. Test with `npm run check-db`. |
| `bad auth` / `Authentication failed` | Wrong database username/password. Edit the database user in Atlas → *Database Access* and reset the password. |
| **Port already in use** (`EADDRINUSE`) | Another program uses port 5000. Close the old terminal running the server, or set `PORT=5001` in `.env` and open `http://localhost:5001`. |
| **npm install fails** | Check your internet, make sure Node is 18+ (`node -v`), delete the `node_modules` folder and `package-lock.json` and run `npm install` again. Make sure you are inside the `backend` folder (`cd backend`). |
| **CORS error** in browser console | Open the site at `http://localhost:5000`. If you use Live Server add its exact address to `CLIENT_ORIGINS` in `.env` and restart the backend. |
| **Invalid API URL / "Cannot reach the server"** | The backend is not running, or `frontend/js/config.js` has a wrong URL. Keep it `''` locally. |
| **Login failure** | Use the same e-mail you registered with. Admin accounts only log in at `/admin/login.html`, customers only at `/user/login.html`. Password reset link is printed in the backend terminal if SMTP is not configured. |
| `JWT_SECRET must be…` | Run `npm run gen-secret` and paste the result into `.env`. |
| **Product image not loading** | Seed images are local files in `frontend/assets/products` – make sure you opened the site through the server. For uploaded images check `backend/uploads` exists (Cloudinary URLs need internet). A broken image shows a placeholder. |
| **Payment verification failure** / "Online payment is not set up" | Keys missing or wrong in `.env` (test keys start `rzp_test_`), restart the backend after editing. Key Secret must belong to the same Key Id. |
| **Missing environment variables** | The server prints which variable is missing. Make sure the file is named exactly `.env` (not `.env.txt`) and is inside `backend/`. |
| Changes in `.env` do nothing | Restart the server (`Ctrl+C`, `npm start`). |
