# DevTrack – Developer Issue & Bug Management System

DevTrack is a lightweight, Jira-inspired issue tracker for software developers. It handles bugs, features and tasks, with priorities, statuses, assignees and due dates, and gives you a live dashboard and a Kanban board. It is built on the MERN stack (MongoDB, Express, React, Node.js).

---

## Problem statement

Small teams and individual developers often track bugs in scattered notes, chat threads or spreadsheets. Full platforms like Jira are powerful but heavy to set up. DevTrack is a focused middle ground: a fast, private workspace where each developer can:

- record issues with consistent structure (type, priority, status, assignee, due date)
- see at a glance what is open, in progress, critical or overdue
- move work through a simple workflow
- keep their data isolated from other users

## Core features

- **Authentication:** register, log in and log out with bcrypt-hashed passwords and JWT. Routes are protected on both the frontend and the backend, and errors are clear (duplicate email, invalid credentials, expired session).
- **User data isolation:** every issue query is scoped to the authenticated user. Another user's issue IDs return `404`.
- **Dashboard:** total, open, in-progress, resolved, critical and resolution-rate statistics, plus status and priority charts and a recently-updated list. Everything is computed with a MongoDB aggregation.
- **Issue management:** full CRUD with readable per-user IDs (`DEV-1`, `DEV-2`, …), search (title, ID, description, assignee), filters (status, priority, type), sorting (newest, oldest, priority, recently updated), inline status and priority changes, a detail page, and a confirmation dialog before delete.
- **Kanban board:** Open, In Progress, Resolved and Closed columns. Move cards with arrow controls or native drag-and-drop. Moves are optimistic, roll back on failure, and are saved through `PATCH /api/issues/:id/status`.
- **UI/UX:** dark, Linear-style interface with sidebar navigation, colored badges, a create/edit modal, toasts, skeleton loaders, empty states, confirmation dialogs, a responsive layout with a mobile drawer, and labeled, accessible forms.
- **Demo data:** an idempotent seed script creates a demo user and 12 realistic issues.
- **Tests:** 18 backend API tests (Vitest + Supertest) run against an isolated in-memory MongoDB, plus 7 documented manual UI test scenarios.

## Technology stack

| Layer    | Technologies |
| -------- | ------------ |
| Frontend | React 19, Vite, Tailwind CSS 3, React Router 7, Axios, Lucide React, Recharts |
| Backend  | Node.js (≥ 20), Express 5, Mongoose 9, jsonwebtoken, bcryptjs, express-validator, dotenv, cors |
| Database | MongoDB (local or Atlas) |
| Testing  | Vitest, Supertest, mongodb-memory-server |
| Tooling  | concurrently, nodemon |

JavaScript is used throughout; there is no TypeScript.

## Application architecture

The React SPA talks to a stateless REST API. In development, Vite proxies `/api/*` to Express, so the browser only ever talks to one origin. Express authenticates each request with a JWT bearer token, validates input, and runs owner-scoped Mongoose queries.

```mermaid
flowchart LR
  subgraph Browser
    UI[React SPA<br/>Vite + Tailwind]
    Ctx[AuthContext / ToastContext]
    Svc[Axios services<br/>JWT interceptor]
    UI --> Ctx --> Svc
  end

  subgraph Server[Express API :5000]
    MW[CORS + JSON parser]
    Auth[protect<br/>JWT middleware]
    Val[express-validator]
    Ctrl[Controllers<br/>auth / issues / dashboard]
    Err[Central error handler]
    MW --> Auth --> Val --> Ctrl
    Ctrl -. errors .-> Err
  end

  DB[(MongoDB<br/>users, issues)]

  Svc -- "/api/* (Vite proxy in dev)" --> MW
  Ctrl -- "Mongoose<br/>owner-scoped queries" --> DB
```

## Project directory structure

```
DevTrack/
├── client/                     # React + Vite frontend
│   ├── src/
│   │   ├── components/         # Badges, Modal, ConfirmDialog, IssueFormModal, StatCard, ...
│   │   ├── context/            # AuthContext, ToastContext
│   │   ├── layouts/            # AppLayout (sidebar), AuthLayout
│   │   ├── pages/              # Login, Register, Dashboard, Issues, IssueDetail, Kanban, NotFound
│   │   ├── services/           # api.js (axios instance), issueService.js
│   │   ├── utils/              # constants (enums, colors), format helpers
│   │   ├── App.jsx             # routes
│   │   └── main.jsx
│   ├── vite.config.js          # dev proxy for /api
│   ├── tailwind.config.js
│   ├── .env.example
│   └── package.json
├── server/                     # Express API
│   ├── src/
│   │   ├── config/             # env.js, db.js
│   │   ├── controllers/        # authController, issueController, dashboardController
│   │   ├── middleware/         # auth (JWT), validate, error
│   │   ├── models/             # User, Issue
│   │   ├── routes/             # authRoutes, issueRoutes, dashboardRoutes
│   │   ├── validators/         # express-validator rule sets
│   │   ├── utils/              # ApiError, asyncHandler, token, seed.js
│   │   ├── app.js              # express app (imported by tests)
│   │   └── server.js           # connects DB and starts listening
│   ├── tests/                  # Vitest + Supertest suites
│   ├── vitest.config.mjs
│   ├── .env.example
│   └── package.json
├── docs/
│   └── code0-development-log.md
├── screenshots/
├── .gitignore
├── package.json                # root scripts (install:all, dev, test, seed, build)
└── README.md
```

## Database schema overview

### User

| Field          | Type     | Notes |
| -------------- | -------- | ----- |
| `name`         | String   | required, 2–60 characters |
| `email`        | String   | required, **unique**, lowercase, validated format |
| `password`     | String   | required, bcrypt hash, `select: false`, never returned in JSON |
| `issueCounter` | Number   | per-user counter for readable issue keys, hidden |
| `createdAt` / `updatedAt` | Date | timestamps |

### Issue

| Field          | Type     | Notes |
| -------------- | -------- | ----- |
| `key`          | String   | readable ID such as `DEV-12`, unique per owner |
| `number`       | Number   | numeric part of the key |
| `title`        | String   | required, 3–150 characters |
| `description`  | String   | optional, max 5000 characters |
| `type`         | String   | enum: `Bug`, `Feature`, `Task` |
| `priority`     | String   | enum: `Critical`, `High`, `Medium`, `Low` |
| `priorityRank` | Number   | internal 1–4 value kept in sync with priority, used for sorting |
| `status`       | String   | enum: `Open`, `In Progress`, `Resolved`, `Closed` |
| `assignee`     | String   | optional free-text name |
| `dueDate`      | Date     | optional |
| `owner`        | ObjectId | ref `User`, required |
| `createdAt` / `updatedAt` | Date | timestamps |

**Indexes:** `{owner, key}` (unique), `{owner, status}`, `{owner, priorityRank}`, `{owner, createdAt}`, plus the unique index on `User.email`.

Issue keys come from an atomic `$inc` on the user's `issueCounter`, so concurrent creates cannot produce duplicate keys.

## API endpoint documentation

Base URL: `http://localhost:5000/api`. All endpoints except register, login and health require `Authorization: Bearer <token>`.

All responses share this shape:

```json
{ "success": true, "data": { } }
{ "success": false, "message": "Human-readable error", "errors": [{ "field": "title", "message": "..." }] }
```

### Authentication

| Method | Endpoint             | Body                          | Success | Errors |
| ------ | -------------------- | ----------------------------- | ------- | ------ |
| POST   | `/auth/register`     | `{ name, email, password }`   | `201 { user, token }` | `400` validation, `409` email exists |
| POST   | `/auth/login`        | `{ email, password }`         | `200 { user, token }` | `400` validation, `401` invalid email or password |
| GET    | `/auth/me`           | –                             | `200 { user }` | `401` missing, invalid or expired token |

### Issues

| Method | Endpoint                 | Description | Success | Errors |
| ------ | ------------------------ | ----------- | ------- | ------ |
| GET    | `/issues`                | List the current user's issues. Query: `search`, `status`, `priority`, `type`, `sort` = `newest` \| `oldest` \| `priority` \| `priority_asc` \| `updated` | `200 { count, data: Issue[] }` | `400` invalid filter |
| GET    | `/issues/:id`            | Get one issue | `200` | `400` invalid id, `404` not found or not owned |
| POST   | `/issues`                | Create. Body: `title` (required), `description`, `type`, `priority`, `status`, `assignee`, `dueDate` (ISO date) | `201` | `400` validation |
| PUT    | `/issues/:id`            | Update any editable field(s) | `200` | `400`, `404` |
| PATCH  | `/issues/:id/status`     | Body: `{ status }` | `200` | `400`, `404` |
| DELETE | `/issues/:id`            | Delete | `200` | `400`, `404` |

`key`, `owner` and timestamps cannot be set by clients; the controller only copies the editable fields listed above.

### Dashboard

| Method | Endpoint            | Returns |
| ------ | ------------------- | ------- |
| GET    | `/dashboard/stats`  | `total, open, inProgress, resolved, closed, critical, criticalOpen, overdue, resolutionRate, byStatus[], byPriority[], byType[], recent[]` |

`resolutionRate` is (Resolved + Closed) ÷ Total, rounded to a whole percent.

### Health

| Method | Endpoint   | Returns |
| ------ | ---------- | ------- |
| GET    | `/health`  | `{ status: "ok", database: "connected", uptime }` (no auth) |

## Prerequisites

- **Node.js 20+** and npm 10+
- **MongoDB**, either:
  - a local MongoDB Community Server 6.0+ (7.0/8.0 recommended), or
  - a free MongoDB Atlas cluster

## Installation

```bash
git clone <your-repo-url> DevTrack
cd DevTrack
npm run install:all
```

## Environment variable configuration

Copy the example files and fill them in:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env     # optional; only needed if the API is not on port 5000
```

### `server/.env`

| Variable         | Required | Example | Description |
| ---------------- | -------- | ------- | ----------- |
| `PORT`           | no       | `5000`  | API port |
| `NODE_ENV`       | no       | `development` | `development` / `production` / `test` |
| `MONGO_URI`      | **yes**  | `mongodb://127.0.0.1:27017/devtrack` | MongoDB connection string |
| `JWT_SECRET`     | **yes** (in production) | long random string | JWT signing key. Development falls back to an insecure placeholder with a warning; production refuses to start without it. |
| `JWT_EXPIRES_IN` | no       | `7d`    | Token lifetime |
| `CLIENT_URL`     | no       | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |

Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### `client/.env`

| Variable                 | Default                 | Description |
| ------------------------ | ----------------------- | ----------- |
| `VITE_API_PROXY_TARGET`  | `http://localhost:5000` | Where the Vite dev server proxies `/api` |
| `VITE_API_URL`           | empty                   | Absolute API origin for production builds hosted separately from the API |

> **macOS note:** AirPlay Receiver (Control Center) listens on port 5000 by default. If `npm run dev` reports that the port is in use, either turn off AirPlay Receiver in *System Settings → General → AirDrop & Handoff*, or set `PORT=5001` in `server/.env` **and** `VITE_API_PROXY_TARGET=http://localhost:5001` in `client/.env`.

`.env` files are git-ignored. Never commit real connection strings or secrets.

## MongoDB setup

**Option A – Local MongoDB**

```bash
# macOS (Homebrew)
brew tap mongodb/brew && brew install mongodb-community
brew services start mongodb-community
# server/.env
MONGO_URI=mongodb://127.0.0.1:27017/devtrack
```

**Option B – MongoDB Atlas**

1. Create a free cluster at https://www.mongodb.com/atlas.
2. Under *Database Access*, create a database user.
3. Under *Network Access*, allow your IP address.
4. Click *Connect → Drivers* and copy the connection string, then set it in `server/.env`:
   ```
   MONGO_URI=mongodb+srv://<username>:<password>@<cluster-host>/devtrack?retryWrites=true&w=majority
   ```

## Local execution

```bash
npm run dev        # API (nodemon) on :5000 + React (Vite) on :5173, concurrently
```

Open http://localhost:5173.

Other root scripts:

| Command               | What it does |
| --------------------- | ------------ |
| `npm run install:all` | Installs root, server and client dependencies |
| `npm run dev`         | Starts the backend and frontend together |
| `npm start`           | Starts the API only (no reload) |
| `npm test`            | Runs the backend test suite |
| `npm run seed`        | Creates demo data |
| `npm run build`       | Builds the frontend into `client/dist` |

## Demo data

```bash
npm run seed
```

This creates (or reuses) a demo account and replaces **only that account's** issues with 12 realistic ones: REST API failures, JWT/auth bugs, MongoDB performance, Kubernetes deployments, responsive UI, Docker images and CI/CD pipelines. It never deletes other users or their data.

**Local demo credentials** (local development only):

| Email                 | Password    |
| --------------------- | ----------- |
| `demo@devtrack.local` | `Demo@1234` |

## Testing

```bash
npm test
```

The backend tests use **Vitest + Supertest** against an **in-memory MongoDB** (`mongodb-memory-server`), so they never touch your development or Atlas database. The first run downloads a MongoDB binary (around 100 MB), which is then cached.

Coverage includes registration, duplicate email, validation errors, login success, wrong password, unknown email, `/auth/me` with valid, missing and invalid tokens, unauthorized access to issues and the dashboard, issue creation with sequential keys, invalid issue data (missing title, bad enums, bad date), malformed and unknown IDs, list, filter, search and sort, PUT updates, PATCH status, deletion, **cross-user access prevention** for GET, PUT, PATCH, DELETE and list, and dashboard statistics isolation.

### Automated test results

Latest local run (17 December 2026, Node.js 20.19.2):

```
$ npm test

 RUN  v4.1.12 .../DevTrack/server

 Test Files  2 passed (2)
      Tests  18 passed (18)
   Duration  5.53s
```

| Suite | Tests | Result |
| ----- | ----- | ------ |
| `tests/auth.test.js` | 9 | 9 passed |
| `tests/issues.test.js` | 9 | 9 passed |
| **Total** | **18** | **18 passed, 0 failed** |

### Frontend production build

```
$ npm run build

vite v8.4.4 building client environment for production...
✓ 2919 modules transformed.
dist/index.html                   0.56 kB │ gzip:   0.36 kB
dist/assets/index-Ws4D1sgX.css   27.82 kB │ gzip:   5.89 kB
dist/assets/index-CueWpVrT.js   814.17 kB │ gzip: 243.47 kB
(!) Some chunks are larger than 500 kB after minification.
✓ built in 692ms
```

Result: **build succeeded**. The only output besides the file list is Vite's chunk-size warning: the single JavaScript bundle is about 814 kB minified (243 kB gzipped), mostly because of Recharts. It is a warning, not an error.

### Manual testing

The developer tested these scenarios by hand in the running application (local MongoDB, demo account from `npm run seed`) on 17 December 2026. The screenshots column points to the captures in [`screenshots/`](screenshots/).

| # | Scenario | Steps | Expected result | Observed result | Status | Evidence |
| - | -------- | ----- | --------------- | --------------- | ------ | -------- |
| 1 | Invalid login credentials | Sign in with the demo email and a wrong password | Login is rejected and an error message is shown; the user stays on the sign-in page | The error banner "Invalid email or password." appeared and the user stayed on the sign-in page | ✅ Pass | [invalid-login.png](screenshots/invalid-login.png) |
| 2 | Required title validation | Open **New issue**, leave Title empty, click **Create issue** | The form is not submitted and the Title field is flagged as required | The Title field was highlighted with the message "Title is required" and no issue was created | ✅ Pass | [title-validation.png](screenshots/title-validation.png) |
| 3 | Issue creation | Fill in the create-issue form and submit | The new issue gets the next readable ID and appears in the issue list | The new issue (e.g. `DEV-15`, "Test API response handling") appeared at the top of **All Issues** | ✅ Pass | [issues-list.png](screenshots/issues-list.png) |
| 4 | Dashboard updates after creation | Note the dashboard totals, create issues, return to **Overview** | Total, Open and resolution rate change to match the new records | Total went from 12 to 14, Open from 5 to 7, resolution rate from 33% to 29%, and the new issues showed under "Recently updated" | ✅ Pass | [dashboard.png](screenshots/dashboard.png) → [dashboard-after-creation.png](screenshots/dashboard-after-creation.png) |
| 5 | Issue details | Click an issue title in the list | The detail page shows ID, type, status, priority, title, description, assignee, due date and timestamps | All of these fields were shown correctly for `DEV-15` | ✅ Pass | [issue-status-update.png](screenshots/issue-status-update.png) |
| 6 | Status change Open → In Progress | On the issue detail page, change Status from Open to In Progress | The new status is saved and shown, and the Updated timestamp changes | `DEV-15` changed from Open to In Progress, and the Updated time (19:17) is later than Created (19:15) | ✅ Pass | [issue-status-update.png](screenshots/issue-status-update.png) |
| 7 | Deletion reduces total count | Delete an issue and confirm the dialog | The issue is removed and the total count drops by one | The total went down by one: after deleting one of the two new issues, the list showed **13 issues**, down from 14 on the dashboard | ✅ Pass (indirect evidence) | [dashboard-after-creation.png](screenshots/dashboard-after-creation.png) → [issues-list.png](screenshots/issues-list.png) |

**Summary:** 7 of 7 manual scenarios passed.

**Deletion evidence is indirect.** No screenshot captures the delete action itself. The evidence is the dashboard total of 14 followed by the issue list showing 13 issues.

**Not covered by this manual pass:** the Kanban board (including moving cards), whether changes survive a page refresh, registration, logout, search, filters, sorting, editing, mobile layouts, and browsers other than the one used. These areas are either covered by the automated API tests only or still need manual verification.

> Jest was tried first, but inside Jest's VM sandbox the MongoDB Node driver 7 failed its server handshake (`Missing required sub-document 'driver' in the client metadata document`). The same code worked in plain Node, so the suite runs on Vitest, which uses the same `describe`/`test`/`expect` API.

## Screenshots

These screenshots were captured from the running application with the seeded demo data.

### Sign-in with invalid credentials
![Sign-in page showing the "Invalid email or password." error](screenshots/invalid-login.png)

### Overview dashboard
![Overview dashboard with statistic cards, status donut chart, priority bar chart and recently updated issues](screenshots/dashboard.png)

### Dashboard after creating issues
![Overview dashboard after two new issues were created, showing updated totals](screenshots/dashboard-after-creation.png)

### Create issue – required title validation
![Create issue modal with the empty Title field flagged as required](screenshots/title-validation.png)

### All Issues
![All Issues table with IDs, type icons, status and priority badges, assignees and dates](screenshots/issues-list.png)

### Issue details after a status change
![Issue detail page for DEV-15 showing status In Progress, priority, assignee, due date and timestamps](screenshots/issue-status-update.png)

There is no Kanban board screenshot yet.

## Known limitations

- Single-user workspaces: there are no teams, shared projects or user-picker assignees. The assignee is a free-text name.
- No pagination: the list endpoint caps results at 500 per request.
- The JWT is stored in `localStorage`, which is simple but exposed to XSS. There are no refresh tokens or server-side revocation.
- There is no rate limiting on the auth endpoints. A rate-limiting plan was drafted during a CodeZero session, but it has not been implemented.
- Passwords only need a minimum length of 6 characters, and JWTs carry no issuer or audience claims.
- Kanban drag-and-drop uses the native HTML5 API, which doesn't work with touch. The arrow buttons work everywhere.
- Column order within the Kanban board is by priority, not manually rankable.
- Frontend tests are not automated. The backend API is covered by automated tests, and the UI was checked with the manual scenarios listed under [Manual testing](#manual-testing).
- The production bundle is not code-split (see build warning above).

## Future improvements

- Teams and projects with role-based access, and real user assignees
- Server-side pagination and saved filters
- HttpOnly cookie sessions or refresh-token rotation, plus rate limiting (`express-rate-limit`)
- Stronger password rules, JWT issuer and audience validation, and token revocation (recommended in CodeZero Activity 1)
- Stricter API validation: reject empty update bodies, whitespace-only strings, repeated query parameters and unknown fields, and validate dates more strictly (recommended in CodeZero Activity 2)
- Additional API tests for expired JWTs, deleted users, duplicate emails that differ only in case or formatting, partial updates and more cross-user operations (recommended in CodeZero Activity 3)
- Comments, attachments and labels on issues
- Manual card ordering on the Kanban board and touch-friendly drag-and-drop
- Frontend component tests (Vitest + React Testing Library) and E2E tests (Playwright)
- Route-level code splitting with `React.lazy`

## Code0 AI IDE development experience

The **CodeZero (Code0) AI IDE** VS Code extension by Frigga Labs was used during development, with **GitHub Copilot** as its AI provider. It was used for three **read-only development reviews**: CodeZero analysed existing source and test files and reported findings and recommendations. **It did not change any application code or tests.**

| # | Activity | Files reviewed | Key findings | Recommendations (not implemented) | Independent verification |
| - | -------- | -------------- | ------------ | --------------------------------- | ------------------------ |
| 1 | Authentication and security review | `auth.js`, `authController.js`, `authValidators.js`, `User.js`, `token.js` | JWT Bearer verification, expiry handling, bcrypt hashing, password field excluded, deleted-user check, login messages that resist account enumeration | Rate limiting, stronger password rules, JWT issuer and audience validation, token revocation | Wrong-credentials login showed the expected error; automated tests passed |
| 2 | Input validation review | `issueValidators.js` | Validation of MongoDB IDs, title and description lengths, enum fields, assignee, ISO dates and query parameters | Reject empty update bodies, whitespace-only strings, repeated query parameters and unknown fields; stricter dates | Empty-title submission was blocked with "Title is required"; valid issues were created |
| 3 | Test coverage review | `auth.test.js`, `issues.test.js` | Coverage of auth, registration, invalid credentials, CRUD, filtering, sorting, status updates, ownership isolation and dashboard statistics | Tests for expired JWTs, deleted users, duplicate emails that differ only in case or formatting, partial updates, more cross-user operations | `npm test` 18 of 18 passed; `npm run build` succeeded; creation, details, status updates and dashboard checked by hand |

**Rate limiting:** a rate-limiting implementation plan was generated and approved in CodeZero, but its completion was not confirmed. **Rate limiting is not implemented** in this codebase.

Findings were checked where practical: through manual tests in the running application (invalid login, empty-title submission, creating issues, issue details, status update, dashboard statistics), the automated test suite (18 of 18 passed) and the production build. Some findings were not independently verified, such as expired-token handling and the deleted-user check; the log lists the checks and gaps for each activity. None of the review recommendations have been implemented yet; they are listed under [Future improvements](#future-improvements).

The full log, with findings, recommendations, verification evidence and outcomes for each activity, is in [`docs/code0-development-log.md`](docs/code0-development-log.md).
