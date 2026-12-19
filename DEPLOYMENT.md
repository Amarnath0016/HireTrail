# HireTrail Deployment Guide

This guide covers deploying the HireTrail backend to Render, the frontend to Vercel, and the database to MongoDB Atlas.

## 1. MongoDB Atlas Setup

1. Create a cluster in MongoDB Atlas and a database user with read/write access to your database (for example, `hiretrail`).
2. Copy the connection string and replace the username, password, and database name:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/hiretrail?retryWrites=true&w=majority
   ```
3. **Network Access:** Render uses dynamic outbound IP addresses by default. In MongoDB Atlas under **Network Access**, add `0.0.0.0/0` (allow access from anywhere) so Render can connect, or restrict access to Render's outbound static IPs if your Render plan provides them. Always keep a strong database password and never commit connection strings to Git.

## 2. Backend Deployment (Render)

Create a new **Web Service** on Render connected to this repository:

| Setting | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm ci` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |

### Server Environment Variables

Set these in the Render service **Environment** tab:

| Variable | Required | Example / Default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | Recommended | `production` | Disables dev HTTP request logging (`morgan`) and enables production behavior. |
| `PORT` | Managed by Render | `10000` (local default: `5000`) | Port the Express server listens on. Render injects this automatically; leave it unset unless you need to override it. |
| `MONGO_URI` | Yes | `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/hiretrail` | MongoDB connection string. Server exits at startup if missing. |
| `JWT_SECRET` | Yes | `<long-random-secret>` | Secret used to sign and verify JWTs. Server exits at startup if missing. |
| `JWT_EXPIRES_IN` | No | `7d` | Lifetime for issued JWTs (defaults to `7d`). |
| `CLIENT_URL` | Yes | `https://your-app.vercel.app` | Allowed frontend origin(s) for CORS. Comma-separated if you have multiple origins (for example, production and a preview domain), with no trailing slash. |

Note: If you want to populate demo data against a target database, run `npm run seed` from `server/` (and `npm run seed -- --destroy` to remove it).

## 3. Frontend Deployment (Vercel)

Import the same repository in Vercel and configure the project:

| Setting | Value |
| --- | --- |
| Root Directory | `client` |
| Framework Preset | `Vite` |
| Build Command | `npm run build` |
| Output Directory | `dist` |

`client/vercel.json` is already included with a catch-all rewrite to `/index.html` so React Router routes such as `/login` and `/register` work on direct navigation and page refreshes.

### Client Environment Variables

Set this in the Vercel project **Settings -> Environment Variables** tab:

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_URL` | Yes | `https://your-backend.onrender.com/api` | Base URL for all Axios API requests (include `/api`, no trailing slash). Redeploy after changing it because Vite embeds `VITE_*` variables at build time. |

After Vercel assigns your production URL, make sure that exact origin (no trailing slash) is listed in `CLIENT_URL` on Render, then redeploy or restart the Render service so CORS allows it.

## 4. Post-Deployment Checks

1. Open `https://your-backend.onrender.com/api/health` and verify a `200` JSON response.
2. Open your Vercel URL, refresh directly on `/login` and `/register`, and confirm neither returns a `404`.
3. Register or sign in, create an application, move a card in Board view, and export CSV to confirm CORS, auth, stats, and CRUD all work end to end.
4. Check the browser DevTools Network tab to confirm API requests target your Render URL with no CORS errors.
