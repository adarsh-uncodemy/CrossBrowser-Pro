# CrossBrowser Pro — Windows Quick Start (No Docker)

**Docker is not used or required.** You only need Node.js, npm, Playwright browsers, and a MongoDB database. For the database, choose either MongoDB Community Server installed directly on Windows or MongoDB Atlas (cloud).

## 1. Install the prerequisites

1. Install **Node.js 22 LTS** (Node.js 20.19+ is also supported). npm is included with Node.js.
2. Choose one MongoDB option:
   - **MongoDB Atlas (easiest; no local database service):** create a free cluster, create a database user, add your current IP address under Network Access, then copy the connection string from Connect → Drivers.
   - **MongoDB Community Server (local):** install MongoDB Community Server for Windows using the official MSI installer. Select the option to install MongoDB as a Windows service. Start the `MongoDB` service from `services.msc`. The default local URI is `mongodb://127.0.0.1:27017/crossbrowser_pro`.

## 2. Run the one-time setup

Extract the ZIP, open the `crossbrowser-pro` folder in VS Code, then double-click **`setup-windows.bat`**. It will:

- Create `backend/.env` and `frontend/.env` from the example files without overwriting existing files.
- Install backend and frontend npm packages.
- Install Playwright's Chromium, Firefox and WebKit browser binaries.

You can also run the commands manually from the project root:

```powershell
cd backend
copy .env.example .env
npm install
npx playwright install chromium firefox webkit
cd ..\frontend
copy .env.example .env
npm install
```

## 3. Configure the database and secret

Open `backend/.env` and set `MONGO_URI` to **one** of these:

```env
# Local MongoDB Community Server
MONGO_URI=mongodb://127.0.0.1:27017/crossbrowser_pro
```

Or paste your MongoDB Atlas connection string:

```env
# MongoDB Atlas (replace the placeholders with your own values)
MONGO_URI=mongodb+srv://YOUR_DB_USER:YOUR_DB_PASSWORD@YOUR_CLUSTER.mongodb.net/crossbrowser_pro?retryWrites=true&w=majority
```

For Atlas, replace the username, password and cluster hostname. If your password contains reserved URL characters (such as `@`, `:`, `/` or `#`), URL-encode the password before putting it in the URI.

Also replace `JWT_SECRET` with a unique random string of at least 32 characters. Keep the other defaults for local development. Set `ALLOW_PRIVATE_TARGETS=true` only when you need to test your own local development website such as `http://localhost:3000`; keep it `false` when testing public websites or deploying the app.

Example development settings:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/crossbrowser_pro
JWT_SECRET=put_a_unique_random_secret_of_at_least_32_characters_here
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
ALLOW_PRIVATE_TARGETS=false
TEST_TIMEOUT_MS=30000
```

## 4. Add demo data (optional)

After MongoDB is running / Atlas is configured, open a terminal in `backend`:

```powershell
npm run seed
```

Demo login:

```text
Email:    demo@crossbrowser.pro
Password: Demo@12345
```

The seed command creates a sample project pointing to `https://uncodemy.com`. You can instead register your own account in the UI and add a website you own or are authorized to test.

## 5. Start the application

**Option A — easiest:** double-click `start-all.bat`. It opens separate terminal windows for the backend and frontend.

**Option B — run manually:** open two VS Code terminals.

Terminal 1 — backend:

```powershell
cd backend
npm run dev
```

Terminal 2 — frontend:

```powershell
cd frontend
npm run dev
```

Open the app at **http://localhost:5173**. Backend health check: **http://localhost:5000/api/health**.

## 6. Run your first browser test

1. Sign in or register.
2. Open Projects and add a website URL you own or have permission to test.
3. Choose **Run browser test**.
4. Select browser engines (Chromium, Firefox, WebKit), viewports and test categories.
5. Start the run and open its report page. Results update while the run executes.
6. On a completed browser/viewport result, choose **Set as baseline**. Run the same test again to compare screenshots against that baseline.
7. Review issues, screenshots and logs, then download the PDF report.

## 7. Troubleshooting

- **MongoDB connection refused:** if using local MongoDB, start the `MongoDB` service from Windows Services (`services.msc`). If using Atlas, check the cluster is active, the database user/password are correct, and your current IP is allowed in Network Access.
- **JWT_SECRET missing/too short:** edit `backend/.env`; use a unique value with 32+ characters.
- **Browser executable missing:** from `backend`, run `npx playwright install chromium firefox webkit` again.
- **Port already in use:** change `PORT` in `backend/.env` or stop the process using port 5000; if you change the port, update `frontend/.env` to match.
- **Local website URL blocked:** set `ALLOW_PRIVATE_TARGETS=true` only for your own local development testing, then restart the backend. Do not expose this configuration to untrusted users.

For API routes, architecture, testing notes and production-hardening guidance, read `README.md`.
