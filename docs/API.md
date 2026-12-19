# HireTrail API Reference

Base URL: `<API_URL>/api` (for local development using `.env.example`, `http://localhost:5001/api`).

All request and response bodies use JSON (`Content-Type: application/json`). Maximum JSON body size is `10kb`. Protected endpoints require a JWT passed in the `Authorization` header:

```text
Authorization: Bearer <token>
```

All `/api` routes are subject to `generalLimiter` (200 requests per 15 minutes per IP). Auth mutation routes (`POST /api/auth/register`, `POST /api/auth/login`) are additionally subject to `authLimiter` (10 requests per 15 minutes per IP). Rate limiting is skipped when `NODE_ENV=test`.

Standard error responses use the format:

```json
{
  "success": false,
  "message": "Error description"
}
```

Validation errors from `express-validator` return `400` with all failing messages joined by `, `.

## Table of Contents

- [Health](#health)
  - [GET /api/health](#get-apihealth)
- [Authentication](#authentication)
  - [POST /api/auth/register](#post-apiauthregister)
  - [POST /api/auth/login](#post-apiauthlogin)
  - [GET /api/auth/me](#get-apiauthme)
- [Applications](#applications)
  - [POST /api/applications](#post-apiapplications)
  - [GET /api/applications](#get-apiapplications)
  - [GET /api/applications/:id](#get-apiapplicationsid)
  - [PUT /api/applications/:id](#put-apiapplicationsid)
  - [DELETE /api/applications/:id](#delete-apiapplicationsid)
- [Stats](#stats)
  - [GET /api/stats](#get-apistats)
- [Common Errors](#common-errors)

---

## Health

### GET /api/health

Checks whether the API server is running and reachable.

- **Auth required:** No

#### Sample Success Response (`200 OK`)

```json
{
  "status": "ok",
  "message": "HireTrail API is running"
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |

---

## Authentication

### POST /api/auth/register

Creates a new user account, hashes the password via the `User` model `pre('save')` hook, and returns a signed JWT.

- **Auth required:** No
- **Rate limit:** `authLimiter` (10 requests / 15 min) + `generalLimiter` (200 requests / 15 min)

#### Request Body Validation (`server/src/routes/authRoutes.js`)

| Field | Required | Rules | Error Message(s) |
| --- | --- | --- | --- |
| `name` | Yes | `trim()`, `notEmpty()`, `isLength({ max: 60 })` | `Name is required`, `Name must be at most 60 characters` |
| `email` | Yes | `trim()`, `isEmail()` | `Please provide a valid email` |
| `password` | Yes | `isLength({ min: 6 })`, `isLength({ max: 72 })` | `Password must be at least 6 characters`, `Password must be at most 72 characters` |

#### Sample Success Response (`201 Created`)

```json
{
  "success": true,
  "token": "<jwt>",
  "user": {
    "id": "66f1a2b3c4d5e6f7a8b9c0d1",
    "name": "Ada Lovelace",
    "email": "ada@example.com"
  }
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | Validation message(s) joined by `, ` | Request body failed `registerValidation` |
| `400` | `Email is already registered` | An account with the lowercased email already exists |
| `400` | `email already exists` | MongoDB unique index duplicate key error (`code: 11000`) |
| `429` | `Too many authentication attempts, please try again later` | `authLimiter` exceeded |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` (or `JWT_SECRET is not configured`) | Unexpected server error |

---

### POST /api/auth/login

Authenticates an existing user and returns a signed JWT.

- **Auth required:** No
- **Rate limit:** `authLimiter` (10 requests / 15 min) + `generalLimiter` (200 requests / 15 min)

#### Request Body Validation (`server/src/routes/authRoutes.js`)

| Field | Required | Rules | Error Message(s) |
| --- | --- | --- | --- |
| `email` | Yes | `trim()`, `isEmail()` | `Please provide a valid email` |
| `password` | Yes | `isLength({ min: 6 })`, `isLength({ max: 72 })` | `Password must be at least 6 characters`, `Password must be at most 72 characters` |

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "token": "<jwt>",
  "user": {
    "id": "66f1a2b3c4d5e6f7a8b9c0d1",
    "name": "Ada Lovelace",
    "email": "ada@example.com"
  }
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | Validation message(s) joined by `, ` | Request body failed `loginValidation` |
| `401` | `Invalid email or password` | User not found or password does not match |
| `429` | `Too many authentication attempts, please try again later` | `authLimiter` exceeded |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` (or `JWT_SECRET is not configured`) | Unexpected server error |

---

### GET /api/auth/me

Returns the profile of the currently authenticated user.

- **Auth required:** Yes (`Bearer` JWT)

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "user": {
    "id": "66f1a2b3c4d5e6f7a8b9c0d1",
    "name": "Ada Lovelace",
    "email": "ada@example.com"
  }
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `401` | `Not authorized, no token provided` | Missing or malformed `Authorization` header |
| `401` | `Not authorized, invalid or expired token` | JWT verification failed |
| `401` | `Not authorized, user not found` | Token valid, but user no longer exists |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |

---

## Applications

All routes under `/api/applications` require a valid JWT (`router.use(protect)`).

Valid `status` values: `wishlist`, `applied`, `interview`, `offer`, `rejected`.

### POST /api/applications

Creates a new application owned by the authenticated user. The `user` field is always taken from `req.user._id`.

- **Auth required:** Yes (`Bearer` JWT)

#### Request Body Validation (`server/src/routes/applicationRoutes.js`)

| Field | Required | Rules | Error Message(s) |
| --- | --- | --- | --- |
| `company` | Yes | `isString()`, `trim()`, `notEmpty()` | `Company must be text`, `Company is required` |
| `role` | Yes | `isString()`, `trim()`, `notEmpty()` | `Role must be text`, `Role is required` |
| `status` | No | `optional()`, `isIn(['wishlist', 'applied', 'interview', 'offer', 'rejected'])` (defaults to `wishlist` in schema) | `Status must be wishlist, applied, interview, offer, or rejected` |
| `jobLink` | No | `optional({ values: 'falsy' })`, `isURL({ protocols: ['http', 'https'], require_protocol: true })` | `Job link must be a valid http or https URL` |
| `location` | No | `optional()`, `isString()`, `trim()` | `Location must be text` |
| `salary` | No | `optional()`, `isString()`, `trim()` | `Salary must be text` |
| `notes` | No | `optional()`, `isString()`, `trim()` | `Notes must be text` |
| `appliedDate` | No | `optional({ values: 'falsy' })`, `isISO8601()` | `Applied date must be a valid date` |
| `followUpDate` | No | `optional({ values: 'falsy' })`, `isISO8601()` | `Follow-up date must be a valid date` |

#### Sample Success Response (`201 Created`)

```json
{
  "success": true,
  "application": {
    "_id": "66f1b0c1d2e3f4a5b6c7d8e9",
    "user": "66f1a2b3c4d5e6f7a8b9c0d1",
    "company": "Stripe",
    "role": "Backend Intern",
    "status": "applied",
    "jobLink": "https://stripe.com/jobs",
    "location": "Remote",
    "salary": "INR 40k/month",
    "notes": "Applied through referral.",
    "appliedDate": "2026-12-10T00:00:00.000Z",
    "followUpDate": "2026-12-20T00:00:00.000Z",
    "createdAt": "2026-12-10T10:00:00.000Z",
    "updatedAt": "2026-12-10T10:00:00.000Z",
    "__v": 0
  }
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | Validation message(s) joined by `, ` | Request body failed `createValidation` or Mongoose validation |
| `401` | `Not authorized, ...` | Missing, invalid, expired token, or user not found |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` | Unexpected server error |

---

### GET /api/applications

Returns a paginated, filtered, and sorted list of applications belonging to the authenticated user.

- **Auth required:** Yes (`Bearer` JWT)

#### Query Parameters Validation (`server/src/routes/applicationRoutes.js`)

| Param | Required | Default | Rules | Error Message(s) |
| --- | --- | --- | --- | --- |
| `search` | No | none | `optional()`, `isString()`, `trim()` (case-insensitive regex-escaped match on `company` or `role`) | `Search must be text` |
| `status` | No | none | `optional({ values: 'falsy' })`, `isIn(['wishlist', 'applied', 'interview', 'offer', 'rejected'])` | `Status filter must be wishlist, applied, interview, offer, or rejected` |
| `page` | No | `1` | `optional()`, `isInt({ min: 1 })` | `Page must be a positive integer` |
| `limit` | No | `10` | `optional()`, `isInt({ min: 1, max: 100 })` | `Limit must be between 1 and 100` |
| `sort` | No | `newest` | `optional({ values: 'falsy' })`, `isIn(['newest', 'oldest', '-createdAt', 'createdAt', 'company', '-company', 'appliedDate', '-appliedDate', 'followUpDate', '-followUpDate'])` | `Invalid sort option` |

Sort mappings in `server/src/controllers/applicationController.js`:

| `sort` value | MongoDB sort |
| --- | --- |
| `newest` / `-createdAt` | `{ createdAt: -1 }` |
| `oldest` / `createdAt` | `{ createdAt: 1 }` |
| `company` | `{ company: 1 }` |
| `-company` | `{ company: -1 }` |
| `appliedDate` | `{ appliedDate: 1 }` |
| `-appliedDate` | `{ appliedDate: -1 }` |
| `followUpDate` | `{ followUpDate: 1 }` |
| `-followUpDate` | `{ followUpDate: -1 }` |

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "data": [
    {
      "_id": "66f1b0c1d2e3f4a5b6c7d8e9",
      "user": "66f1a2b3c4d5e6f7a8b9c0d1",
      "company": "Stripe",
      "role": "Backend Intern",
      "status": "applied",
      "location": "Remote",
      "createdAt": "2026-12-10T10:00:00.000Z",
      "updatedAt": "2026-12-10T10:00:00.000Z",
      "__v": 0
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | Validation message(s) joined by `, ` | Query params failed `listValidation` |
| `401` | `Not authorized, ...` | Missing, invalid, expired token, or user not found |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` | Unexpected server error |

---

### GET /api/applications/:id

Returns a single application owned by the authenticated user. Returns `404` if the application does not exist or belongs to a different user.

- **Auth required:** Yes (`Bearer` JWT)

#### Path Parameters Validation (`server/src/routes/applicationRoutes.js`)

| Param | Required | Rules | Error Message |
| --- | --- | --- | --- |
| `id` | Yes | `param('id').isMongoId()` | `Invalid application ID` |

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "application": {
    "_id": "66f1b0c1d2e3f4a5b6c7d8e9",
    "user": "66f1a2b3c4d5e6f7a8b9c0d1",
    "company": "Stripe",
    "role": "Backend Intern",
    "status": "applied",
    "location": "Remote",
    "createdAt": "2026-12-10T10:00:00.000Z",
    "updatedAt": "2026-12-10T10:00:00.000Z",
    "__v": 0
  }
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | `Invalid application ID` | `:id` is not a valid MongoDB ObjectId |
| `401` | `Not authorized, ...` | Missing, invalid, expired token, or user not found |
| `404` | `Application not found` | No matching application owned by the authenticated user |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` | Unexpected server error |

---

### PUT /api/applications/:id

Updates one or more allowed fields on an application owned by the authenticated user. Only fields in `UPDATABLE_FIELDS` (`company`, `role`, `status`, `jobLink`, `location`, `salary`, `notes`, `appliedDate`, `followUpDate`) are copied into the update object.

- **Auth required:** Yes (`Bearer` JWT)

#### Path and Body Validation (`server/src/routes/applicationRoutes.js`)

| Location | Field | Required | Rules | Error Message(s) |
| --- | --- | --- | --- | --- |
| Path | `id` | Yes | `isMongoId()` | `Invalid application ID` |
| Body | `company` | No | `optional()`, `isString()`, `trim()`, `notEmpty()` | `Company must be text`, `Company cannot be empty` |
| Body | `role` | No | `optional()`, `isString()`, `trim()`, `notEmpty()` | `Role must be text`, `Role cannot be empty` |
| Body | `status` | No | `optional()`, `isIn(['wishlist', 'applied', 'interview', 'offer', 'rejected'])` | `Status must be wishlist, applied, interview, offer, or rejected` |
| Body | `jobLink` | No | `optional({ values: 'falsy' })`, `isURL({ protocols: ['http', 'https'], require_protocol: true })` | `Job link must be a valid http or https URL` |
| Body | `location` | No | `optional()`, `isString()`, `trim()` | `Location must be text` |
| Body | `salary` | No | `optional()`, `isString()`, `trim()` | `Salary must be text` |
| Body | `notes` | No | `optional()`, `isString()`, `trim()` | `Notes must be text` |
| Body | `appliedDate` | No | `optional({ values: 'falsy' })`, `isISO8601()` | `Applied date must be a valid date` |
| Body | `followUpDate` | No | `optional({ values: 'falsy' })`, `isISO8601()` | `Follow-up date must be a valid date` |

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "application": {
    "_id": "66f1b0c1d2e3f4a5b6c7d8e9",
    "user": "66f1a2b3c4d5e6f7a8b9c0d1",
    "company": "Stripe",
    "role": "Backend Intern",
    "status": "interview",
    "notes": "Technical screen scheduled",
    "createdAt": "2026-12-10T10:00:00.000Z",
    "updatedAt": "2026-12-12T08:30:00.000Z",
    "__v": 0
  }
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | Validation message(s) joined by `, ` | `:id` or body failed `updateValidation` or Mongoose validators |
| `401` | `Not authorized, ...` | Missing, invalid, expired token, or user not found |
| `404` | `Application not found` | No matching application owned by the authenticated user |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` | Unexpected server error |

---

### DELETE /api/applications/:id

Deletes an application owned by the authenticated user. Returns `404` if it does not exist or belongs to another user.

- **Auth required:** Yes (`Bearer` JWT)

#### Path Parameters Validation (`server/src/routes/applicationRoutes.js`)

| Param | Required | Rules | Error Message |
| --- | --- | --- | --- |
| `id` | Yes | `param('id').isMongoId()` | `Invalid application ID` |

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "message": "Application deleted"
}
```

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `400` | `Invalid application ID` | `:id` is not a valid MongoDB ObjectId |
| `401` | `Not authorized, ...` | Missing, invalid, expired token, or user not found |
| `404` | `Application not found` | No matching application owned by the authenticated user |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` | Unexpected server error |

---

## Stats

### GET /api/stats

Computes dashboard summary metrics for the authenticated user using a MongoDB `$match` + `$facet` aggregation pipeline.

- **Auth required:** Yes (`Bearer` JWT)
- **Request parameters:** None

#### Sample Success Response (`200 OK`)

```json
{
  "success": true,
  "stats": {
    "statusCounts": {
      "wishlist": 3,
      "applied": 6,
      "interview": 4,
      "offer": 2,
      "rejected": 3
    },
    "totalApplications": 18,
    "addedLast7Days": 5,
    "upcomingFollowUps": 9,
    "upcomingFollowUpList": [
      {
        "_id": "66f1b0c1d2e3f4a5b6c7d8e9",
        "company": "Postman",
        "role": "Software Engineering Intern",
        "status": "interview",
        "followUpDate": "2026-12-19T10:00:00.000Z"
      }
    ]
  }
}
```

Notes:
- `statusCounts` always includes all five status keys, defaulting to `0`.
- `addedLast7Days` counts documents with `createdAt >= now - 7 days`.
- `upcomingFollowUps` counts documents with `followUpDate` between `startOfToday` (UTC `00:00:00.000`) and `now + 7 days`.
- `upcomingFollowUpList` uses the same date window, sorted by `followUpDate` ascending, capped at `5` items, projecting `company`, `role`, `status`, and `followUpDate` (plus `_id`).

#### Error Responses

| Status | Message | Reason |
| --- | --- | --- |
| `401` | `Not authorized, ...` | Missing, invalid, expired token, or user not found |
| `429` | `Too many requests, please try again later` | `generalLimiter` exceeded |
| `500` | `Internal server error` | Unexpected server error |

---

## Common Errors

| Status | Message | Cause |
| --- | --- | --- |
| `404` | `Route not found: <originalUrl>` | Request path did not match any registered Express route |
| `400` | `Invalid <path>: <value>` | Mongoose `CastError` |
| `400` | `<field> already exists` | MongoDB duplicate key error (`code: 11000`) |
| `413` | Payload Too Large | Request body exceeded `express.json({ limit: '10kb' })` (handled by `errorHandler` using Express error `statusCode` if set, otherwise `500`) |
| `429` | `Too many requests, please try again later` | General `/api` rate limiter hit |
| `500` | `Internal server error` | Unhandled server error |
