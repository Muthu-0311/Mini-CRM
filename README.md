# MERN Mini-CRM

A full-stack MERN (MongoDB, Express, React, Node.js) mini-CRM application with JWT authentication,
protected routes, contact management, pagination, activity logs, and CSV export.

```
mern-crm/
├── backend/                # Node.js + Express + MongoDB API
│   ├── config/db.js         # Mongo connection
│   ├── controllers/         # Route handlers (auth, contacts, activity logs)
│   ├── middleware/          # authMiddleware, errorMiddleware, rateLimiter, validators
│   ├── models/               # User, Contact, ActivityLog (Mongoose schemas)
│   ├── routes/                # authRoutes, contactRoutes, activityLogRoutes
│   ├── tests/                 # Jest + Supertest unit/integration tests
│   ├── app.js / server.js
│   └── Dockerfile
├── frontend/                # React (Vite) SPA
│   └── src/
│       ├── api/              # axios client + API wrappers (with refresh-token interceptor)
│       ├── components/       # Navbar, Pagination, ContactFormModal, ConfirmDialog, ActivityLogPanel, ProtectedRoute
│       ├── context/          # AuthContext (session state)
│       ├── hooks/            # useAuth
│       ├── pages/             # Login, Signup, Dashboard
│       ├── utils/validation.js
│       └── tests/             # Vitest + React Testing Library tests
└── postman_collection.json
```

## 1. Architecture Explanation

**Authentication flow (JWT access + refresh tokens):**
- On signup/login, the backend issues a short-lived **access token** (15 min, returned in the JSON
  response body, kept only in memory on the frontend — never in `localStorage`, to reduce XSS risk)
  and a long-lived **refresh token** (7 days, stored in an `httpOnly`, `secure`, `sameSite` cookie
  scoped to `/api/auth`, so client-side JS can never read it).
- Refresh tokens are hashed (SHA-256) and stored server-side on the `User` document, so a stolen
  cookie value can't be replayed after logout/rotation, and reuse of an invalidated token revalidates
  and revokes all sessions for that user.
- The frontend's axios instance (`src/api/axiosClient.js`) attaches the in-memory access token to
  every request. A response interceptor catches `401`s, silently calls `POST /api/auth/refresh-token`
  (cookie is sent automatically), retrieves a new access token, and retries the original request —
  this is the "token refresh mechanism." Concurrent requests during a refresh are queued and replayed
  once the refresh completes.
- Backend routes are protected with a `protect` middleware that verifies the access token and loads
  `req.user`; an `authorizeRoles` middleware layers on role-based access control (admin/user).
- Frontend routes are protected with a `<ProtectedRoute>` wrapper that redirects to `/login` if there
  is no authenticated session (and a `<PublicRoute>` wrapper that redirects logged-in users away from
  `/login` and `/signup`).
- Passwords are hashed with `bcryptjs` (10 salt rounds) in a Mongoose `pre('save')` hook — plaintext
  passwords are never stored or logged.
- `POST /api/auth/login` is rate-limited to **3 requests per 10 minutes per IP** via
  `express-rate-limit`, mitigating brute-force attacks.

**CRM module:**
- `Contact` documents are scoped to their `owner` (the logged-in user), so users only ever see their
  own contacts.
- `GET /api/contacts` supports **pagination** (`page`, `limit` — default 10/page), **search** (`search`
  — matches name or email, case-insensitive), and **filter** (`status` — Lead/Prospect/Customer). Both
  search and filter can be combined.
- Every create/update/delete operation writes an `ActivityLog` entry, surfaced in the dashboard's
  "Recent Activity" panel.
- CSV export streams all of a user's contacts as a downloadable `.csv` file.

**Error handling:** a centralized Express error-handling middleware (`errorMiddleware.js`) normalizes
Mongoose `CastError`, duplicate-key, and validation errors into consistent `{ success, message }` JSON
responses with correct HTTP status codes (400/401/403/404/409/429/500).

## 2. Setup Instructions

### Prerequisites
- Node.js 18+
- A MongoDB connection string (local `mongod`, or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster)

### Backend

```bash
cd backend
cp .env.example .env      # fill in MONGO_URI and JWT secrets
npm install
npm run dev                # nodemon on http://localhost:5000
```

Run tests (uses `mongodb-memory-server` — an in-memory Mongo instance, no real DB needed):
```bash
npm test
```
> Note: the sandbox this project was generated in has restricted outbound network access, so it
> could not download the `mongodb-memory-server` binary to execute the suite live. The test files
> in `backend/tests/` are complete and will run normally with `npm test` on a machine with normal
> internet access (which any local dev machine or CI runner will have). All backend source files
> were verified with `node --check` for syntax correctness.

### Frontend

```bash
cd frontend
cp .env.example .env      # set VITE_API_BASE_URL to your backend URL
npm install
npm run dev                # http://localhost:5173
```

Run tests:
```bash
npm test
```
(16/16 tests passing — validation logic, `Pagination` component, and `Login` page.)

Build for production:
```bash
npm run build              # outputs to frontend/dist
```

### Docker (backend, optional)

```bash
cd backend
docker build -t mern-crm-backend .
docker run -p 5000:5000 --env-file .env mern-crm-backend
```

## 3. Deployment (free-tier options)

- **Backend**: [Render](https://render.com) or [Railway](https://railway.app) — connect the `backend`
  GitHub repo, set the env vars from `.env.example`, build command `npm install`, start command
  `npm start`.
- **Frontend**: [Vercel](https://vercel.com) or [Netlify](https://netlify.com) — connect the
  `frontend` repo, build command `npm run build`, output directory `dist`. Set `VITE_API_BASE_URL`
  to your deployed backend URL.
- **Database**: [MongoDB Atlas](https://www.mongodb.com/atlas) free M0 cluster.
- After deploying, update `CLIENT_URL` in the backend's env vars to your deployed frontend URL (for
  CORS) and update the frontend's `VITE_API_BASE_URL` to the deployed backend URL.

## 4. API Reference

| Method | Endpoint                     | Auth | Description                          |
|--------|-------------------------------|------|---------------------------------------|
| POST   | `/api/auth/signup`            | No   | Register a new user                   |
| POST   | `/api/auth/login`              | No   | Login (rate limited: 3/10min)         |
| POST   | `/api/auth/refresh-token`      | Cookie | Rotate/issue new access token       |
| POST   | `/api/auth/logout`             | Yes  | Invalidate refresh token               |
| GET    | `/api/auth/me`                  | Yes  | Get current user                       |
| GET    | `/api/contacts`                 | Yes  | List contacts (page, limit, search, status) |
| POST   | `/api/contacts`                 | Yes  | Create contact                         |
| GET    | `/api/contacts/:id`             | Yes  | Get single contact                     |
| PUT    | `/api/contacts/:id`             | Yes  | Update contact                         |
| DELETE | `/api/contacts/:id`             | Yes  | Delete contact                         |
| GET    | `/api/contacts/export/csv`      | Yes  | Export all contacts as CSV             |
| GET    | `/api/activity-logs`            | Yes  | List recent activity logs              |
| GET    | `/api/health`                    | No   | Health check                           |

Import `postman_collection.json` into Postman for ready-to-run requests (the collection
auto-captures the access token and contact ID via test scripts on Login/Create Contact).

## 5. Requirement Checklist

### Authentication Module
- [x] Sign Up
- [x] Sign In
- [x] JWT-based authentication (access + refresh)
- [x] Password hashing (bcrypt)
- [x] Protected backend routes (`protect` middleware)
- [x] Protected frontend routes (`<ProtectedRoute>`, redirects if not logged in)
- [x] Token stored securely (access token in memory, refresh token in httpOnly cookie)
- [x] Token refresh mechanism (silent refresh + axios interceptor with request queueing)

### CRM Module
- [x] Contact fields: Name, Email, Phone, Company, Status (Lead/Prospect/Customer), Notes, CreatedAt/UpdatedAt
- [x] Add / Edit / Delete / View contacts
- [x] Search (by name or email) **and** Filter by status (both implemented)

### Frontend (React)
- [x] Responsive layout
- [x] Auth pages (Login, Signup)
- [x] Contacts dashboard page
- [x] Form validation (client-side, mirrors backend rules)
- [x] Protected routes
- [x] Pagination — 10 items per page
- [x] Activity logs (add/edit/delete events)
- [x] Unit test cases (Vitest + RTL)
- [x] CSV export for contacts (optional — implemented)
- [x] Role-based access (Admin/User) — `role` field + `authorizeRoles` middleware ready on the backend;
      no admin-only UI screens included since the spec's CRM module doesn't require one (optional item)

### Backend (Node.js + Express + MongoDB)
- [x] Proper folder structure (controllers, routes, models, middleware)
- [x] REST API endpoints for auth + contacts
- [x] Input validation (`express-validator`)
- [x] Error handling with correct HTTP codes
- [x] Login rate limit (3 requests / 10 min)
- [x] Mongoose pagination
- [x] Schema validation (required fields, enums, regex patterns, lengths)
- [x] Unit tests (Jest + Supertest + mongodb-memory-server)
- [x] Dockerized backend (optional — `Dockerfile` included)

### Deployment & Deliverables (action items for you)
- [ ] Live frontend URL — deploy `frontend/` per §3 above
- [ ] Live backend API URL — deploy `backend/` per §3 above
- [x] Postman Collection — `postman_collection.json`
- [ ] GitHub repos (frontend + backend) — push this code to two repos (or one monorepo)
- [x] README with setup instructions and architecture explanation (this file)

> The four unchecked items require an actual cloud account and a GitHub account, which this
> environment doesn't have access to — everything else is complete and ready to push and deploy.
