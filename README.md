# CrossBrowser Pro

A full-stack cross-browser website testing workspace built with React, Express, MongoDB and Playwright. It launches real Playwright browser sessions, records browser/viewport results, captures screenshots and exposes an authenticated API with a PDF report endpoint.

> **No Docker required.** Run the project directly on Windows/macOS/Linux with Node.js and npm. Connect either to MongoDB Community Server installed on your computer or to MongoDB Atlas. On Windows, see [`START-HERE.md`](./START-HERE.md) and the included `.bat` helper scripts.

## What is included

- JWT authentication (register, login, current-user endpoint) with bcrypt password hashing.
- Project CRUD with ownership checks and target URL validation.
- Test-run configuration for Chromium, Firefox and WebKit, with desktop/laptop/tablet/mobile viewport presets.
- Playwright execution worker with page-load, functional, responsive overflow, broken-image, console, JavaScript, network, performance and screenshot checks.
- Incrementally saved execution results, run cancellation, test history and issue aggregation.
- Screenshot evidence, saved per-browser visual baselines, pixel-difference images, and downloadable PDF reports.
- Responsive React dashboard, projects, test runs, run details, issue triage and settings pages.

## Requirements

- Node.js 20.19+ (Node.js 22 LTS recommended)
- npm (included with Node.js)
- MongoDB Community Server installed and running locally **or** a MongoDB Atlas connection string
- Playwright browser binaries (installed from the backend folder)

## 1. Set up MongoDB (without Docker)

Choose one database option:

### Option A — MongoDB Community Server on your computer

Install MongoDB Community Server for your operating system. On Windows, use the official MSI installer and enable installation as a Windows service. Start the `MongoDB` service; the default connection URI is:

```env
MONGO_URI=mongodb://127.0.0.1:27017/crossbrowser_pro
```

### Option B — MongoDB Atlas

Create a cluster, create a database user, allow your current IP address in Network Access, and copy the connection string from **Connect → Drivers**. Put it in `backend/.env` and replace the placeholders:

```env
MONGO_URI=mongodb+srv://YOUR_DB_USER:YOUR_DB_PASSWORD@YOUR_CLUSTER.mongodb.net/crossbrowser_pro?retryWrites=true&w=majority
```

URL-encode reserved characters in the database password. Never commit your real `.env` file or share database credentials.

## 2. Configure and install the backend

From a terminal in the project root:

```powershell
cd backend
copy .env.example .env
npm install
npx playwright install chromium firefox webkit
```

Edit `backend/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/crossbrowser_pro
JWT_SECRET=replace_with_a_unique_random_secret_of_at_least_32_characters
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
ALLOW_PRIVATE_TARGETS=false
TEST_TIMEOUT_MS=30000
```

Use your Atlas URI instead of the local URI when appropriate. Replace `JWT_SECRET` with a unique random string of at least 32 characters. `ALLOW_PRIVATE_TARGETS=true` is useful only when testing your own local development site (for example `http://localhost:3000`). Keep it `false` for public websites and deployments. Do not expose a service that allows arbitrary private-network targets to untrusted users.

Start the backend:

```powershell
npm run dev
```

The API health endpoint is `http://localhost:5000/api/health`.

Optional demo data (run in another backend terminal after the database is available):

```powershell
npm run seed
```

Demo login: `demo@crossbrowser.pro` / `Demo@12345`. The seed command creates a sample project pointing to `https://uncodemy.com`. The demo account is for local evaluation only; remove or change it before deployment.

## 3. Configure and install the frontend

Open another terminal from the project root:

```powershell
cd frontend
copy .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173`, register an account or use the seeded demo login. The default API URL is `http://localhost:5000/api` and can be changed in `frontend/.env` using `VITE_API_URL`.

On Windows, the included `setup-windows.bat` automates dependency installation and Playwright browser downloads. `start-all.bat` opens backend and frontend terminals after setup and environment configuration. `start-backend.bat` and `start-frontend.bat` can be used separately.

## 4. API reference

All routes except `/api/health`, `/api/auth/register` and `/api/auth/login` require:

```http
Authorization: Bearer <JWT>
```

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | API health |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Sign in |
| GET | `/api/auth/me` | Current user |
| GET / POST | `/api/projects` | List / create projects |
| GET / PATCH / DELETE | `/api/projects/:id` | Read / update / delete project |
| GET | `/api/runs` | List test runs |
| POST | `/api/runs` | Queue a browser test run |
| GET | `/api/runs/:id` | Read run and incremental results |
| POST | `/api/runs/:id/cancel` | Cancel a queued/running run |
| POST | `/api/runs/:id/baseline` | Save/replace a visual baseline from a completed browser screenshot |
| GET | `/api/runs/:id/report.pdf` | Download PDF report |
| GET | `/api/analytics/overview` | Dashboard totals and recent runs |
| GET | `/api/analytics/issues` | Aggregate failed/error assertions |

### Create a test run

```json
{
  "projectId": "YOUR_PROJECT_ID",
  "browsers": ["chromium", "firefox", "webkit"],
  "viewports": ["desktop", "mobile"],
  "categories": ["functional", "responsive", "visual", "performance", "console", "network"]
}
```

A test run is limited to 12 browser/viewport combinations to avoid unbounded local resource consumption. Execution happens in the backend process and saves results after each combination. For multi-instance/high-volume production use, move this worker to a durable queue (for example BullMQ + Redis) and use isolated browser workers.

## 5. Important testing notes

- Chromium, Firefox and WebKit are browser engines. Playwright does not provide every exact branded browser build or every physical device.
- The mobile/tablet options are viewport/device-scale emulation, not remote physical devices. Test on real devices for final release confidence.
- The functional checks are generic smoke checks (document render, title, interactive element discovery and image loading); they do not infer or execute every business workflow on a website. Add project-specific test scripts for login, checkout and other critical journeys.
- Visual checks capture screenshots. On a completed browser/viewport card, select **Set as baseline**. The next run compares that screenshot with the saved baseline using pixelmatch (default tolerance: 0.5% differing pixels) and saves a diff image when pixels differ. Baselines are separate for each project, browser engine and viewport. Dynamic content can create noisy diffs, so use stable test data and review the diff before treating it as a defect.
- Network errors can include third-party resources blocked by consent, ad blockers, CORS or remote service policies. Review the request details before treating each as a product defect.
- Only test websites you own or are authorized to assess. URL validation blocks private/reserved targets by default unless the local-development flag is enabled. Production deployments should additionally use outbound network controls, strict egress allowlists, isolated browser workers, job limits and monitoring.

## 6. Production hardening recommendations

Before a public/team deployment: set `ALLOW_PRIVATE_TARGETS=false`; configure TLS and a secure CORS allowlist; use a strong secret manager for JWT keys; use durable queue workers and per-run resource limits; protect screenshot artifacts with authenticated downloads/object storage; add audit logs, retention policies and monitoring; and restrict which websites a user may submit. The included implementation is a local MVP foundation, not a hardened multi-tenant hosted browser farm.
