# HireTrail

HireTrail is a full-stack job and internship application tracker built with MongoDB, Express 5, React 19, and Node.js. Students applying to dozens of roles often lose track of where each application stands, which links or notes belong to which company, and when to follow up. HireTrail puts every application, status stage, follow-up date, and pipeline metric in one authenticated workspace with both list and Kanban board views.

## Links

- Live Demo: LIVE_URL
- API Health Check: API_URL/api/health
- Demo Video: VIDEO_URL

Demo login: `demo@hiretrail.dev` / `demo1234` (seeded via `npm run seed` in `server/`).

## Features

### Authentication
- Account registration and sign-in with email and password validation on both client and server
- Password hashing with `bcryptjs` (salt rounds: 10) before saving to MongoDB
- JWT-based stateless authentication with configurable expiry (`JWT_EXPIRES_IN`, default `7d`)
- Automatic session restoration on page load via `GET /api/auth/me`
- Protected frontend routes (`ProtectedRoute`) and protected backend routes (`protect` middleware)
- Show/hide password toggle and inline field validation on login and registration forms

### Applications
- Full CRUD for job and internship applications (company, role, status, job link, location, salary, notes, applied date, follow-up date)
- Five pipeline statuses: `wishlist`, `applied`, `interview`, `offer`, `rejected`
- List view with 6 cards per page, pagination controls, and inline delete confirmation
- Kanban board view (`@hello-pangea/dnd`) with five draggable status columns, optimistic UI updates, and automatic rollback on failure
- Live search by company or role (350ms debounce, regex-escaped on the server), status filter, and sorting (newest, oldest, company A-Z/Z-A, follow-up date)
- Follow-up urgency tags (`Overdue` and `Due soon` within 2 UTC days) shown on active applications (hidden for `offer` and `rejected`)
- Client-side CSV export across all paginated records (`hiretrail-applications-YYYY-MM-DD.csv`) with RFC 4180 escaping
- Request cancellation via `AbortController` to avoid stale responses overwriting newer filters

### Dashboard and Analytics
- Four summary cards: Total, Interviews, Offers, and Follow-ups this week
- Bar chart of applications by status using Recharts, synchronized with the active light/dark theme
- Upcoming follow-ups list showing up to 5 applications due between start of today (UTC) and 7 days ahead, sorted soonest first
- Server-side calculation using a single MongoDB aggregation pipeline (`$match` + `$facet`)
- Automatic stats refresh after creating, editing, moving, or deleting an application

### UI and Experience
- Light and dark mode toggle with OS `prefers-color-scheme` fallback, `localStorage` persistence, and an inline pre-paint script to prevent theme flash
- Saved view mode preference (`list` or `board`) in `localStorage`
- Toast notification system for create, update, delete, move, and CSV export feedback
- Loading states using spinners and shimmer skeleton layouts for list, board, and stats sections
- Accessible modal form with keyboard focus trapping, Escape to close, and focus restoration
- Route-level and vendor/chart code splitting via `React.lazy` and Vite manual chunks (`vendor`, `charts`)
- Responsive layout with breakpoints at 640px, 1024px, and 1280px

### Security
- HTTP security headers via `helmet`
- Rate limiting via `express-rate-limit` (200 requests per 15 min on `/api`, 10 requests per 15 min on `/api/auth/register` and `/api/auth/login`, skipped when `NODE_ENV=test`)
- Origin-checked CORS configured via `CLIENT_URL` (supports comma-separated origins)
- Request JSON body size cap of `10kb`
- Startup environment validation (`MONGO_URI`, `JWT_SECRET`) that fails fast if required values are missing
- Password field excluded from Mongoose queries by default (`select: false`) and capped at 72 characters for bcrypt safety
- Strict field allowlisting (`UPDATABLE_FIELDS`) on updates and ownership derived from `req.user._id`
- Per-user ownership scoping on all reads, updates, deletes, and stats queries (cross-user ID lookups return `404`)
- `trust proxy` set to `1` for accurate client IP detection behind reverse proxies

## Tech Stack

| Layer | Technologies |
| --- | --- |
| Frontend | React 19, React Router 7, Axios, Recharts, `@hello-pangea/dnd`, `lucide-react`, plain CSS with custom properties |
| Backend | Node.js (ES Modules), Express 5, `jsonwebtoken`, `bcryptjs`, `express-validator`, `helmet`, `cors`, `express-rate-limit`, `morgan`, `dotenv` |
| Database | MongoDB, Mongoose 9 |
| Tooling | Vite 8, `@vitejs/plugin-react`, Nodemon, GitHub Actions |
| Testing | Jest 30, Supertest 7, `mongodb-memory-server` 12 |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas (database) |

## Architecture and Folder Structure

```mermaid
flowchart LR
    Browser["React Client (Vite / Vercel)"] -->|"HTTPS + Bearer JWT"| MW

    subgraph API["Express 5 API (Render)"]
        direction TB
        MW["Middleware: helmet, morgan (dev), cors, generalLimiter (200/15m), express.json (10kb)"]
        Routes["Routes: /api/health, /api/auth, /api/applications, /api/stats"]
        RouteMW["Route Middleware: authLimiter (10/15m), validateRequest, protect"]
        Controllers["Controllers + Mongoose Models (User, Application)"]
        Err["notFoundHandler + errorHandler"]
        MW --> Routes --> RouteMW --> Controllers --> Err
    end

    Controllers -->|"Mongoose 9"| DB[("MongoDB Atlas")]
```

```text
HireTrail/
├── .github/workflows/       GitHub Actions CI workflow running server tests and client build
├── client/                  React 19 + Vite frontend application
│   ├── public/              Static public assets (favicon)
│   └── src/
│       ├── api/             Shared Axios instance with JWT request interceptor
│       ├── components/      Reusable UI components (cards, modal form, Kanban board, stats, navbar, filters)
│       ├── constants/       Shared application status definitions and labels
│       ├── context/         React Context providers for auth, theme, and toast notifications
│       ├── pages/           Lazy-loaded route pages (LoginPage, RegisterPage, DashboardPage)
│       ├── services/        Reserved empty directory for frontend services
│       └── utils/           Frontend helpers for CSV export and date formatting
├── docs/                    Project documentation (ARCHITECTURE.md, API.md) and screenshots
│   └── screenshots/         Six PNG screenshots embedded in this README
└── server/                  Express 5 + Mongoose 9 backend API
    ├── src/
    │   ├── config/          Database connection and startup environment variable validation
    │   ├── controllers/     Request handlers for auth, applications CRUD, and stats aggregation
    │   ├── middleware/      JWT auth, error handler, rate limiters, and request validation
    │   ├── models/          Mongoose schemas and indexes (User, Application)
    │   ├── routes/          Express route definitions and express-validator rules
    │   ├── scripts/         Demo user and sample data seed/destroy script
    │   └── utils/           ApiError class and asyncHandler wrapper
    └── tests/               Jest + Supertest integration tests with in-memory MongoDB
```

## Setup and Installation

### Prerequisites
- Node.js 22 (matches the CI workflow)
- npm
- A running MongoDB instance (local MongoDB or MongoDB Atlas)

### Steps

1. Clone the repository:
   ```bash
   git clone <REPOSITORY_URL>
   cd HireTrail
   ```

2. Install server dependencies:
   ```bash
   cd server
   npm install
   ```

3. Install client dependencies:
   ```bash
   cd ../client
   npm install
   ```

4. Create environment files from the provided examples:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```

5. Edit `server/.env` with your MongoDB connection string (`MONGO_URI`) and a long random `JWT_SECRET`.

## Environment Variables

### Server (`server/.env`)

| Variable | Required | Default / Example | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `5001` in `.env.example` (`5000` fallback in code) | Port the Express server listens on |
| `MONGO_URI` | Yes | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/hiretrail` | MongoDB connection string; server exits if missing |
| `JWT_SECRET` | Yes | `replace_with_a_long_random_string` | Secret used to sign and verify JWTs; server exits if missing |
| `JWT_EXPIRES_IN` | No | `7d` | Expiration lifetime for issued JWTs |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated, trailing slashes stripped |
| `NODE_ENV` | No | unset (`production` in hosting, `test` in Jest) | Controls `morgan` dev logging and skips rate limiters when set to `test` |

### Client (`client/.env`)

| Variable | Required | Default / Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | No | `http://localhost:5001/api` (code falls back to `/api`) | Base URL for Axios requests; embedded at Vite build time |

Note: During local development, `client/vite.config.js` also proxies `/api` requests to `http://localhost:5001`.

## How to Run

### Start Development Servers

Backend (from `server/`):
```bash
npm run dev
```
Use `npm start` to run with Node directly (without Nodemon).

Frontend (from `client/`):
```bash
npm run dev
```

### Seed Demo Data

Populate the demo account (`demo@hiretrail.dev` / `demo1234`) with 18 sample applications across all five statuses (from `server/`):
```bash
npm run seed
```

Remove the demo user and their applications (from `server/`):
```bash
npm run seed -- --destroy
```

### Run Tests

From `server/`:
```bash
npm test
```

### Build Frontend for Production

From `client/`:
```bash
npm run build
```

Preview the production build locally (from `client/`):
```bash
npm run preview
```

For deployment instructions covering MongoDB Atlas, Render, and Vercel, see [DEPLOYMENT.md](DEPLOYMENT.md).

## Screenshots

### Login Page
![HireTrail login page with split desktop layout](docs/screenshots/login%20copy.png)
Split desktop sign-in layout featuring the brand panel, email/password inputs with icons, password visibility toggle, and theme toggle.

### Dashboard Overview and Analytics
![HireTrail dashboard summary cards, chart, and upcoming follow-ups](docs/screenshots/dashboard-list1.png)
Top of the dashboard showing the four summary cards, status bar chart, and upcoming follow-ups for the next 7 days.

### Applications List View
![HireTrail applications list view with filters and cards](docs/screenshots/dashboard-list2.png)
Search bar, status filter, sort selector, and application cards displaying status badges, follow-up urgency tags, notes, and edit/delete actions.

### Kanban Board View
![HireTrail Kanban board view with five status columns](docs/screenshots/kanban.png)
Five draggable status columns (`Wishlist`, `Applied`, `Interview`, `Offer`, `Rejected`) with compact cards and follow-up indicators.

### Add Application Modal
![HireTrail add application modal form](docs/screenshots/add-modal.png)
Modal dialog for creating or editing an application with fields for company, role, status, location, salary, job link, applied date, follow-up date, and notes.

### Dark Mode
![HireTrail dashboard in dark mode](docs/screenshots/dark-mode.png)
Dashboard rendered in dark mode with matching Recharts grid, axis, tooltip, and bar colors.

## Testing Approach

The backend has **21 integration tests** across 3 suites using Jest 30, Supertest 7, and `mongodb-memory-server` 12 (run sequentially via `--runInBand` with Node's `--experimental-vm-modules` flag). Each suite starts an isolated in-memory MongoDB instance and clears all collections between test cases. Rate limiters are automatically skipped when `NODE_ENV=test`.

| Test File | Tests | Coverage |
| --- | --- | --- |
| `server/tests/auth.test.js` | 7 | Valid registration (password omitted from response), registration validation errors (`400`), valid login (`200`), invalid password (`401`), unauthenticated `/api/auth/me` (`401`), >72-character password rejection (`400`), auth rate limit disabled in test env |
| `server/tests/applications.test.js` | 7 | Unauthenticated access (`401`), creating an application (`201`), creation validation errors (`400`), list isolation and cross-user `GET` returning `404`, updating an owned application (`200`), cross-user `PUT`/`DELETE` returning `404`, deleting an owned application (`200`) and confirming `404` afterward |
| `server/tests/stats.test.js` | 7 | Zero counts for new users, per-status counts and total, `addedLast7Days` and `upcomingFollowUps` date windows, unauthenticated access (`401`), UTC boundary inclusion (start of today and +7 days), follow-up list sorting and 5-item cap, cross-user stats isolation |

Continuous integration runs via GitHub Actions (`.github/workflows/ci.yml`) on every `push` and `pull_request` using Node.js 22 with two jobs:
- `Server tests`: runs `npm ci` and `npm test` in `server/`
- `Client build`: runs `npm ci` and `npm run build` in `client/`

There are currently no automated frontend tests.

## Known Limitations

- No email or push reminders for upcoming or overdue follow-up dates; follow-ups are only visible inside the dashboard.
- JWTs are stored in `localStorage` with no refresh token mechanism or server-side token revocation.
- No file uploads (such as resumes or cover letters).
- Free-tier hosting cold start on the live backend can delay the first request after inactivity.

## Future Improvements

- Email or scheduled notifications for upcoming and overdue follow-ups.
- Move authentication tokens to `HttpOnly` cookies with short-lived access tokens and refresh tokens.
- Add resume and cover letter attachment support via object storage.
- Add automated frontend component and end-to-end tests.
- Add bulk actions or status history tracking for individual applications.

## Documentation

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Request flow, auth flow, data models, ownership checks, `$facet` aggregation, Kanban optimistic updates, error handling, security measures, and design decisions.
- [docs/API.md](docs/API.md) — Full endpoint reference with validation rules, sample responses, and error codes.
- [DEPLOYMENT.md](DEPLOYMENT.md) — Deployment guide for MongoDB Atlas, Render, and Vercel.

## AI Development Experience

### Tools used
- **Code0** — AI coding assistant used for code reviews, architectural explanations, refactoring prompts, and edge-case brainstorming
- **GitHub Copilot** — Inline code completion and boilerplate assistance
- **VS Code** — Primary editor and debugging environment
- **GitHub Actions** — Automated CI checks (server tests and client build)
- **Jest, Supertest, and MongoDB Memory Server** — Backend integration testing and verification

### Code0 activities

#### 1. Security Review of `applicationController.js`
- **What I asked:** “Review `applicationController.js` for bugs, security issues, and missing edge cases. List them by severity, but do not change anything yet.”
- **What Code0 helped with:** Guided the review focus around ownership checks, update allowlisting, and cross-user access risks. I also inspected the file manually because the Code0 chat could not be submitted programmatically.
- **What I verified myself:** Tested `Ada` and `Grace` accounts with `GET`, `PUT`, and `DELETE` requests using another user’s application ID. Cross-user requests returned `404`, and the original application remained unchanged.
- **Outcome:** Confirmed security behavior was already correct and added regression test coverage to protect ownership rules.

#### 2. Aggregation Pipeline Walkthrough for `statsController.js`
- **What I asked:** “Explain `statsController.js` stage by stage. Explain `$facet` and why it is used instead of separate queries.”
- **What Code0 helped with:** Used as a guide to break down the aggregation pipeline and the purpose of `$facet`; completed the full review manually because the Code0 chat could not be submitted.
- **What I verified myself:** Traced the `$match`, `$facet`, status-count, date-window, and follow-up sorting logic and confirmed the behavior through integration tests.
- **Outcome:** Validated understanding of the pipeline and verified that it gathers all dashboard metrics in a single database round trip.

#### 3. Edge-Case Test Generation for `/api/stats`
- **What I asked:** “Suggest three edge cases for the stats endpoint that are not covered by the existing tests, then write tests for them in the same style.”
- **What Code0 helped with:** Served as a starting point for identifying missing test scenarios, which I then filtered and selected myself.
- **What I verified myself:** Added tests for unauthenticated access (`401`), the seven-day UTC date boundaries, and the five-item follow-up limit and sorting. Also performed mutation testing by altering the aggregation condition to confirm the tests caught the incorrect result.
- **Outcome:** Expanded the backend test suite from 17 to 21 tests, with all 21 passing.

#### 4. Refactoring Shared Date Formatting Logic
- **What I asked:** “The date formatting logic is duplicated in `ApplicationCard.jsx` and `StatsSection.jsx`. Extract it into `client/src/utils/formatDate.js` and update both components to preserve identical behavior.”
- **What Code0 helped with:** Guided the refactor plan to extract duplicated formatting logic into a single reusable utility.
- **What I verified myself:** Reviewed both updated components and the new utility file, ran the client production build, and confirmed that displayed date formats remained unchanged.
- **Outcome:** Eliminated duplicate date-formatting code by centralizing it in `client/src/utils/formatDate.js`.

#### 5. Kanban Board State & Error Handling Review
- **What I asked:** “Review the Kanban board implementation and suggest improvements for drag-and-drop state updates, API failures, and user feedback.”
- **What Code0 helped with:** Helped evaluate optimistic UI updates, server rollback behavior, and consistent toast notification patterns.
- **What I verified myself:** Inspected the board component and application update API, then manually tested moving cards, cancelling moves, and triggering API failures.
- **Outcome:** Implemented optimistic updates with automatic rollback on failure and clear success/error feedback via the toast system.

### Other AI tools
- **GitHub Copilot:** Used in VS Code for inline suggestions and speeding up repetitive test/component boilerplate, with all generated logic reviewed and verified before committing.
