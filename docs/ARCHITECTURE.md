# HireTrail Architecture

This document describes how the HireTrail frontend, backend, and database work together based on the current codebase.

## 1. Request Flow (Browser to Database)

1. A React component (for example `DashboardPage`, `StatsSection`, or `AuthContext`) sends an HTTP request using the shared Axios instance (`client/src/api/axios.js`).
2. The Axios base URL is set to `import.meta.env.VITE_API_URL` (falling back to `/api`, which `client/vite.config.js` proxies to `http://localhost:5001` in development).
3. Before leaving the browser, the Axios request interceptor reads `hiretrail_token` from `localStorage` and attaches `Authorization: Bearer <token>` if present.
4. On the Express 5 server (`server/src/app.js`), the request passes through global middleware in this order:
   - `app.set('trust proxy', 1)` so client IPs are read correctly behind a reverse proxy (Render).
   - `helmet()` sets security headers and hides `X-Powered-By`.
   - `morgan('dev')` logs requests only when `NODE_ENV` is neither `production` nor `test`.
   - `cors(...)` checks the `Origin` header against comma-separated origins from `CLIENT_URL` (defaulting to `http://localhost:5173`, with trailing slashes stripped). Requests with no `Origin` header are allowed for CLI tools and tests.
   - `generalLimiter` applies a 200 requests / 15 min limit across `/api` (skipped in `test` mode).
   - `express.json({ limit: '10kb' })` parses JSON bodies up to 10 KB.
5. The router matches `/api/health`, `/api/auth`, `/api/applications`, or `/api/stats`.
6. Route-specific middleware runs as configured:
   - `authLimiter` on `/api/auth/register` and `/api/auth/login` (10 requests / 15 min, skipped in `test` mode).
   - `protect` on `/api/auth/me`, all `/api/applications` routes, and `/api/stats`.
   - `express-validator` rule arrays followed by `validateRequest`.
7. Controllers execute business logic via Mongoose 9 models (`User`, `Application`) against MongoDB. Async controllers are wrapped in `asyncHandler` so rejected promises pass automatically to `errorHandler`.
8. If no route matches, `notFoundHandler` forwards a `404` `ApiError`. All errors end up in `errorHandler`, which returns `{ success: false, message }`.

Server startup (`server/src/server.js`) runs `validateEnv()` and `connectDatabase()` before calling `app.listen()`. It also handles `SIGTERM` gracefully (closing the HTTP server first, then MongoDB) and exits on `unhandledRejection` or HTTP server errors.

## 2. Authentication Flow

HireTrail uses stateless JWT authentication with a `Bearer` token stored on the client.

```mermaid
sequenceDiagram
    participant U as User / Browser
    participant AC as AuthContext
    participant AX as Axios Interceptor
    participant API as Express Auth / Protected Routes
    participant DB as MongoDB (User)

    U->>AC: Submit login or register form
    AC->>AX: POST /auth/login or /auth/register
    AX->>API: Request (no token yet)
    API->>DB: Create user (bcrypt pre-save) or findOne().select('+password')
    DB-->>API: User document
    API->>API: Compare password (login) and sign JWT ({ userId })
    API-->>AC: { success: true, token, user }
    AC->>AC: Save token to localStorage ('hiretrail_token') and update state

    Note over AC,DB: Subsequent API calls and page reloads
    U->>AC: Reload page or open /
    AC->>AX: GET /auth/me (if token exists in localStorage)
    AX->>AX: Attach Authorization: Bearer <token>
    AX->>API: GET /auth/me
    API->>API: protect verifies JWT & calls User.findById(decoded.userId)
    DB-->>API: User document (password excluded)
    API-->>AC: { success: true, user }
```

### Register (`POST /api/auth/register`)
- Validates `name` (required, max 60), `email` (valid email), and `password` (6–72 chars; 72 is bcrypt's input byte limit).
- Checks if an account already exists for `email.toLowerCase()` and throws `ApiError(400, 'Email is already registered')` if found.
- Calls `User.create({ name, email, password })`. The Mongoose `pre('save')` hook hashes the password with `bcryptjs` (salt rounds: `10`) when `isModified('password')` is true.
- Signs a JWT containing `{ userId: user._id }` with `process.env.JWT_SECRET` and expiry `process.env.JWT_EXPIRES_IN || '7d'`.
- Returns `201` with `{ success: true, token, user: { id, name, email } }` (no password).

### Login (`POST /api/auth/login`)
- Validates `email` and `password` (6–72 chars).
- Queries `User.findOne({ email: email.toLowerCase() }).select('+password')` because `password` has `select: false` on the schema.
- Uses `user.comparePassword(password)` (`bcrypt.compare`). If the user is missing or the password does not match, returns `401` with `'Invalid email or password'` (same message in both cases to avoid revealing whether an email exists).
- Returns `200` with `{ success: true, token, user: { id, name, email } }`.

### `protect` Middleware (`server/src/middleware/auth.js`)
- Reads `req.headers.authorization` and verifies it starts with `'Bearer '`. If missing, passes `ApiError(401, 'Not authorized, no token provided')`.
- Calls `jwt.verify(token, process.env.JWT_SECRET)`.
- Looks up `User.findById(decoded.userId)` (so deleted users cannot continue using an old token). If not found, passes `ApiError(401, 'Not authorized, user not found')`.
- Attaches the user document to `req.user` and calls `next()`.
- Any JWT verification error (invalid signature, malformed, expired) is caught and forwarded as `ApiError(401, 'Not authorized, invalid or expired token')`.

### Axios Interceptor and `AuthContext`
- `client/src/api/axios.js` defines `TOKEN_STORAGE_KEY = 'hiretrail_token'` and registers a request interceptor (`attachAuthToken`) that reads the token from `localStorage` on every request and sets `config.headers.Authorization = 'Bearer ' + token`.
- `client/src/context/AuthContext.jsx` tracks `user`, `token`, and `isLoading`.
  - On mount, if a token exists in `localStorage`, it calls `GET /auth/me`. On success, it populates `user`. On failure (stale or expired token), it removes `hiretrail_token` from `localStorage` and resets `token` and `user` to `null`.
  - `login()` and `register()` call `saveSession()` to write the token to `localStorage` and update React state.
  - `logout()` deletes `hiretrail_token` and resets `token` and `user` to `null`.
- `ProtectedRoute` waits while `isLoading` is true (rendering a full-screen `Spinner`) and redirects unauthenticated users to `/login`.

## 3. Data Models

Both models live in `server/src/models/` and use Mongoose `{ timestamps: true }` to automatically manage `createdAt` and `updatedAt`.

### `User` (`server/src/models/User.js`)

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `name` | `String` | `required`, `trim: true` |
| `email` | `String` | `required`, `unique: true`, `lowercase: true`, `trim: true` |
| `password` | `String` | `required`, `minlength: 6`, `select: false` (excluded from queries by default) |
| `createdAt` | `Date` | Managed by Mongoose `timestamps: true` |
| `updatedAt` | `Date` | Managed by Mongoose `timestamps: true` |

Hooks and methods:
- `pre('save')`: hashes `password` with `bcrypt.genSalt(10)` and `bcrypt.hash` only when `this.isModified('password')` is true.
- `methods.comparePassword(enteredPassword)`: runs `bcrypt.compare(enteredPassword, this.password)`.

### `Application` (`server/src/models/Application.js`)

| Field | Type | Constraints / Options |
| --- | --- | --- |
| `user` | `ObjectId` | `ref: 'User'`, `required` |
| `company` | `String` | `required`, `trim: true` |
| `role` | `String` | `required`, `trim: true` |
| `status` | `String` | `enum: ['wishlist', 'applied', 'interview', 'offer', 'rejected']`, `default: 'wishlist'` |
| `jobLink` | `String` | Optional, `trim: true` |
| `location` | `String` | Optional, `trim: true` |
| `salary` | `String` | Optional, `trim: true` |
| `notes` | `String` | Optional, `trim: true` |
| `appliedDate` | `Date` | Optional |
| `followUpDate` | `Date` | Optional |
| `createdAt` | `Date` | Managed by Mongoose `timestamps: true` |
| `updatedAt` | `Date` | Managed by Mongoose `timestamps: true` |

Indexes defined on `applicationSchema`:

| Index | Purpose |
| --- | --- |
| `{ user: 1, createdAt: -1 }` | Listing a user's applications newest-first and counting `addedLast7Days` in stats |
| `{ user: 1, status: 1 }` | Filtering a user's applications by status and grouping `byStatus` in stats |
| `{ user: 1, followUpDate: 1 }` | Sorting by `followUpDate` and finding upcoming follow-ups in stats |

## 4. Ownership Check and Why It Returns `404`

Every application operation enforces ownership on the server using `req.user._id` (from the verified JWT), never from request body fields:

- **Create**: Explicitly sets `user: req.user._id`, ignoring any `user` field in `req.body`.
- **List (`GET /api/applications`)**: Initializes `filter = { user: req.user._id }` before adding optional `status` or `search` filters.
- **Get single (`GET /api/applications/:id`)**: Queries `Application.findOne({ _id: req.params.id, user: req.user._id })`.
- **Update (`PUT /api/applications/:id`)**: Calls `Application.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, updates, { returnDocument: 'after', runValidators: true })`, copying only keys listed in `UPDATABLE_FIELDS`.
- **Delete (`DELETE /api/applications/:id`)**: Calls `Application.findOneAndDelete({ _id: req.params.id, user: req.user._id })`.
- **Stats (`GET /api/stats`)**: Starts the aggregation pipeline with `$match: { user: new mongoose.Types.ObjectId(req.user._id) }`.

When a single-record query finds no document matching both `_id` and `user`, it throws `ApiError(404, 'Application not found')`. Returning `404` instead of `403` prevents revealing whether an application ID exists under another user's account.

## 5. Pagination, Search, and Sorting

Handled in `getApplications` (`server/src/controllers/applicationController.js`):

- **Pagination**:
  - Defaults to `page = 1` and `limit = 10` on the API (`limit` is validated between `1` and `100`).
  - Computes `skip = (page - 1) * limit`.
  - Runs `Application.find(filter).sort(sortBy).skip(skip).limit(limit)` and `Application.countDocuments(filter)` concurrently with `Promise.all`.
  - Computes `totalPages = Math.ceil(total / limit)`.
  - On the frontend (`DashboardPage.jsx`), list view requests `limit = 6` (`PAGE_SIZE`), while board view requests `page = 1` and `limit = 100` (`BOARD_PAGE_SIZE`) with no status filter so all five columns remain visible.
- **Status filter**:
  - If `req.query.status` is provided (and valid), sets `filter.status = req.query.status`.
- **Search**:
  - The frontend debounces search input by `350ms` and cancels outdated in-flight requests using `AbortController`.
  - On the backend, regex special characters are escaped (`req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')`) so inputs like `C++` do not throw a `RegExp` error or act as unintended regex patterns.
  - Builds a case-insensitive `RegExp` and matches `{ $or: [{ company: searchRegex }, { role: searchRegex }] }`.
- **Sorting**:
  - Maps `req.query.sort` against a fixed `SORT_OPTIONS` object, falling back to `newest` (`{ createdAt: -1 }`):
    - `newest` / `-createdAt`: `{ createdAt: -1 }`
    - `oldest` / `createdAt`: `{ createdAt: 1 }`
    - `company`: `{ company: 1 }`
    - `-company`: `{ company: -1 }`
    - `appliedDate`: `{ appliedDate: 1 }`
    - `-appliedDate`: `{ appliedDate: -1 }`
    - `followUpDate`: `{ followUpDate: 1 }`
    - `-followUpDate`: `{ followUpDate: -1 }`

## 6. Stats Aggregation with `$facet`

`GET /api/stats` (`server/src/controllers/statsController.js`) calculates all dashboard metrics in one MongoDB round trip using `Application.aggregate()`.

Date boundaries computed per request:
- `now = new Date()`
- `sevenDaysAgo = now - 7 days`
- `startOfToday = now` with `setUTCHours(0, 0, 0, 0)` (so date-only `followUpDate` values stored at midnight UTC for today are included)
- `sevenDaysFromNow = now + 7 days`

Because `aggregate()` does not auto-cast strings like Mongoose `find()` does, `req.user._id` is explicitly wrapped with `new mongoose.Types.ObjectId(req.user._id)`.

Pipeline stages:
1. **`$match`**: Keeps only documents where `user` equals the authenticated user's `ObjectId`.
2. **`$facet`**: Runs five independent sub-pipelines against those matched documents:
   - `byStatus`: `{ $group: { _id: '$status', count: { $sum: 1 } } }`
   - `totalCount`: `{ $count: 'count' }`
   - `addedLast7Days`: `{ $match: { createdAt: { $gte: sevenDaysAgo } } }` followed by `{ $count: 'count' }`
   - `upcomingFollowUps`: `{ $match: { followUpDate: { $gte: startOfToday, $lte: sevenDaysFromNow } } }` followed by `{ $count: 'count' }`
   - `upcomingFollowUpList`: matches the same `followUpDate` window, sorts ascending (`{ followUpDate: 1 }`), limits to `5`, and projects `{ company: 1, role: 1, status: 1, followUpDate: 1 }`

After aggregation, the controller initializes `statusCounts` with `0` for all five statuses in `APPLICATION_STATUSES` and overlays values from `byStatus`. Missing `$count` results default to `0` (`?.count || 0`).

## 7. Kanban Optimistic Update and Rollback

Dragging a card in `BoardView.jsx` (`@hello-pangea/dnd`) triggers `handleDragEnd(result)`:
- Drops outside any column (`!destination`) or back into the same column (`destination.droppableId === source.droppableId`) are ignored.
- Cross-column drops call `onStatusChange(draggableId, destination.droppableId)`, which maps to `handleMoveApplication(applicationId, newStatus)` in `DashboardPage.jsx`.

`handleMoveApplication` performs an optimistic update with rollback:
1. **Snapshot**: Saves the current `applications` array into `previousApplications`.
2. **Optimistic state update**: Immediately updates the moved item's `status` in React state so the card stays in the destination column without waiting for the network.
3. **API request**: Calls `PUT /api/applications/${applicationId}` with `{ status: newStatus }`.
4. **On success**: Calls `refreshStats()` (incrementing `statsRefreshKey`) so `StatsSection` re-fetches `GET /api/stats` and updates summary cards and the chart.
5. **On failure (rollback)**: Restores `setApplications(previousApplications)` and displays an error toast with the server error message (or a fallback message).

Note: `BoardView` is lazy-loaded via `React.lazy` so users who only use List view do not download the `@hello-pangea/dnd` bundle.

## 8. Error Handling Approach

- **`ApiError` (`server/src/utils/ApiError.js`)**: Custom `Error` subclass that attaches an HTTP `statusCode` and calls `Error.captureStackTrace`.
- **`asyncHandler` (`server/src/utils/asyncHandler.js`)**: Wraps async route handlers in `try/catch` and forwards thrown errors to `next(error)`.
- **`validateRequest` (`server/src/middleware/validateRequest.js`)**: Reads `express-validator` results, joins all error messages with `', '`, and forwards `ApiError(400, message)`.
- **`notFoundHandler` (`server/src/middleware/errorHandler.js`)**: Registered after all routes; creates `ApiError(404, 'Route not found: ' + req.originalUrl)`.
- **`errorHandler` (`server/src/middleware/errorHandler.js`)**: Centralized JSON formatter returning `{ success: false, message }` with default status `500`. It maps known database errors to `400`:
  - Mongoose `ValidationError`: joins field error messages.
  - MongoDB duplicate key (`code === 11000`): returns `<field> already exists`.
  - Mongoose `CastError`: returns `Invalid <path>: <value>`.

On the client, API errors read `error.response?.data?.message` and surface feedback via inline field/form errors, error banners (with a Retry button for list loading failures), or toast notifications.

## 9. Security Measures

| Measure | Implementation |
| --- | --- |
| Security HTTP headers | `helmet()` applied globally in `server/src/app.js` (also disables `X-Powered-By`). |
| General rate limiting | `generalLimiter` limits `/api` to `200` requests per 15 minutes (`express-rate-limit`, `standardHeaders: true`, `legacyHeaders: false`). Skipped when `NODE_ENV === 'test'`. |
| Auth rate limiting | `authLimiter` limits `POST /api/auth/register` and `POST /api/auth/login` to `10` requests per 15 minutes to slow brute-force attempts. Skipped when `NODE_ENV === 'test'`. |
| Proxy trust | `app.set('trust proxy', 1)` ensures rate limiters read the real client IP behind Render's proxy. |
| Body size limit | `express.json({ limit: '10kb' })` caps incoming JSON payloads. |
| CORS restriction | `checkCorsOrigin` compares incoming `Origin` headers against comma-separated URLs from `CLIENT_URL` (trailing slashes stripped). |
| Environment validation | `validateEnv()` runs at startup and exits with code `1` if `MONGO_URI` or `JWT_SECRET` is missing or blank. |
| Password storage & bounds | Hashed with `bcryptjs` (salt rounds: `10`), hidden from queries via `select: false`, and capped at 72 chars in validation to match bcrypt's truncation limit. |
| Field allowlisting | Updates copy only fields listed in `UPDATABLE_FIELDS`; creation takes `user` strictly from `req.user._id`. |
| URL & regex safety | `jobLink` validation restricts URLs to `http`/`https` with protocol required; search input escapes regex metacharacters. |
| Ownership isolation | All application and stats queries filter by `req.user._id`; cross-user access returns `404`. |

## 10. Main Design Decisions

- **Express 5 + ES Modules**: Uses modern native `import`/`export` across both server and client with async middleware support.
- **Separate `app.js` and `server.js`**: Keeps Express setup decoupled from `app.listen()` and DB connection so Supertest can import `app` directly in tests.
- **Return `404` on cross-user access**: Prevents leaking whether another user owns a given application ID.
- **Single `$facet` aggregation for stats**: Computes all five dashboard metrics in one database query instead of issuing multiple round trips.
- **JWT in `localStorage` with Axios interceptor**: Keeps authentication simple across separate frontend (Vercel) and backend (Render) origins without cookie/CSRF setup, at the tradeoff of no `HttpOnly` protection or refresh tokens.
- **In-memory MongoDB for tests**: `mongodb-memory-server` runs isolated integration tests without needing an external database in CI or locally.
- **Explicit `UPDATABLE_FIELDS` allowlist**: Prevents mass-assignment of protected fields such as `user` or `_id` during `PUT` requests.
- **Optimistic updates on Kanban drag-and-drop**: Provides immediate visual feedback while keeping state consistent via snapshot rollback on API errors.
- **Route-level and vendor/chart code splitting**: `React.lazy` splits pages, `BoardView`, and `StatsSection`, while Vite groups `react`/`react-router` and `recharts` into separate chunks so initial load stays smaller.
- **Client-side CSV export across pages**: Fetches all pages with `limit=100` using existing `GET /api/applications` rather than adding a separate backend export endpoint.
