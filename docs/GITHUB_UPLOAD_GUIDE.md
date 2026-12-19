# Uploading ShopSmart to GitHub (account: https://github.com/KDeepikarani)

## Before you start – protect your secrets
The project already contains a `.gitignore` that excludes `.env`, `node_modules`, uploads and logs. **Never** upload `backend/.env` (it holds your MongoDB password, JWT secret and Razorpay secret). Only `.env.example` is uploaded.

## Method 1 – VS Code terminal (Git)
1. Install Git: https://git-scm.com/downloads (check with `git --version`). First time only:
   ```
   git config --global user.name "Your Name"
   git config --global user.email "you@example.com"
   ```
2. **Create the repository:** log in at https://github.com → **+ → New repository** → name it e.g. `shopsmart-ecommerce` → Public → *do not* tick "Add a README" (the project already has one) → **Create repository**. Copy the URL, e.g. `https://github.com/KDeepikarani/shopsmart-ecommerce.git`.
3. In VS Code open the `ShopSmart` folder, open a terminal in the **project root** (the folder with `backend` and `frontend`) and run:
   ```
   git init
   git add .
   git status
   ```
   **Check the list:** `backend/.env` and `node_modules` must NOT appear. 
   ```
   git commit -m "Initial ShopSmart full-stack project"
   git branch -M main
   git remote add origin https://github.com/KDeepikarani/shopsmart-ecommerce.git
   git push -u origin main
   ```
   (Replace the URL with yours. GitHub will ask you to sign in in the browser, or use a Personal Access Token as the password.)
4. **Verify:** refresh the repository page – you should see `backend`, `frontend`, `docs`, `README.md`. Open `backend` and confirm there is **no `.env` file**.
5. **Push future changes:**
   ```
   git add .
   git commit -m "Describe what you changed"
   git push
   ```

## Method 2 – GitHub Desktop (no commands)
1. Install https://desktop.github.com and sign in.
2. *File → Add local repository…* → choose the `ShopSmart` folder → if asked, click *create a repository*.
3. Check the changed-files list: `.env` must not be there. Write a summary ("Initial ShopSmart project") → **Commit to main** → **Publish repository** (untick "Keep this code private" if you want it public).

## If you accidentally uploaded secrets
Deleting the file is not enough – the old commit still contains it. **Change the secrets immediately:** reset the MongoDB user password in Atlas, generate a new `JWT_SECRET`, regenerate the Razorpay keys. Then remove the file from Git (`git rm --cached backend/.env`) and commit.

## Make the repo look professional
Add screenshots to the README, a short description and topics (`nodejs`, `express`, `mongodb`, `razorpay`, `ecommerce`), and mention in the README that payments run in Razorpay *Test mode*.
