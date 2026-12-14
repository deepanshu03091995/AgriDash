# AgriDash — Farm Management Dashboard

A modern, responsive **Farm Management Dashboard** built with the **MERN stack** (MongoDB, Express.js, React.js, Node.js). It helps small and medium-sized farms run their entire operation digitally — fields, crops, labor, equipment, expenses, tasks, and reports — instead of paper records or spreadsheets.

## Screenshots

![Dashboard — summary cards, expense charts, upcoming tasks, harvest schedule, recent expenses](docs/screenshots/dashboard.jpg)

| | |
| --- | --- |
| ![Login](docs/screenshots/login.jpg) | ![Field Management](docs/screenshots/fields.jpg) |
| ![Tasks list](docs/screenshots/tasks.jpg) | ![Tasks calendar](docs/screenshots/tasks-calendar.jpg) |
| ![Expense Management](docs/screenshots/expenses.jpg) | ![Reports & Analytics](docs/screenshots/reports.jpg) |

## Features

- **Dashboard** — total fields, active crops, workers, monthly expenses, upcoming tasks, upcoming harvests, expense charts (Recharts).
- **Field Management** — add/edit/delete fields with area, soil type, location, and irrigation details.
- **Crop Management** — varieties, planting dates, growth stages, expected/actual harvest dates, and yields.
- **Labor Management** — workers, daily attendance, assigned tasks, wages, and labor expenses.
- **Equipment Management** — machinery, maintenance schedule, fuel consumption, availability.
- **Expense Management** — seeds, fertilizer, pesticides, irrigation, labor, equipment, fuel, and more.
- **Task & Calendar** — schedule planting, irrigation, fertilization, pest control, and harvesting in a list or month calendar view.
- **Reports & Analytics** — crop-wise production, field-wise performance, labor costs, and profit/loss over a date range.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, Vite 5, React Router 6, Tailwind CSS 3, Axios, Recharts, lucide-react |
| Backend | Node.js 20+, Express 4, Mongoose 8, JWT, bcryptjs, express-validator, express-rate-limit, helmet, winston |
| Database | MongoDB 7 |
| Delivery | Docker + Docker Compose (frontend / backend / mongo services), nginx reverse proxy |

## Project structure

```
farm-management-dashboard/
├── docker-compose.yml          # mongo + backend + frontend services
├── .env.example                # root compose variables
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── package.json
│   ├── server.js               # entry point, graceful shutdown
│   └── src/
│       ├── app.js              # Express wiring (helmet, cors, limits, routes, errors)
│       ├── config/             # env, db, logger
│       ├── models/             # User, Field, Crop, Worker, Attendance, Equipment, Expense, Task
│       ├── routes/             # REST routers with validation chains
│       ├── controllers/        # auth, dashboard, reports, worker, expense, task
│       ├── services/           # dashboard + reports aggregations
│       ├── middleware/         # protect/authorize, validate, rateLimiter, errorHandler
│       ├── utils/              # ApiError, catchAsync, crudFactory
│       └── seed/seed.js        # demo data (npm run seed)
├── frontend/
│   ├── Dockerfile  nginx.conf  index.html  vite/tailwind/postcss configs
│   └── src/
│       ├── api/client.js       # axios instance with JWT interceptor
│       ├── context/AuthContext.jsx
│       ├── components/         # Layout(sidebar+topbar), Modal, DataTable, Form, ui, ProtectedRoute
│       ├── pages/              # Login, Dashboard, Fields, Crops, Labor, Equipment, Expenses, Tasks, Reports
│       └── utils/format.js
├── docs/API.md                 # REST API reference
└── docs/screenshots/           # app screenshots used in this README
```

## Quick start with Docker

```bash
cd farm-management-dashboard
cp .env.example .env        # set a strong MONGO_ROOT_PASSWORD and JWT_SECRET
docker compose up --build -d
```

> Only the **root `.env`** is needed for Docker — the compose file passes all backend config
> (including `JWT_SECRET` and the Mongo URI) into the containers via `environment:`.
> `backend/.env` is only used for local non-Docker development.

- Web app: <http://localhost> (nginx on port 80, proxies `/api` to the backend)
- API health: <http://localhost/api/health>

Seed demo data inside the backend container:

```bash
docker compose exec backend npm run seed
```

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@agridash.test` | `Admin@1234` |
| Manager | `manager@agridash.test` | `Manager@1234` |
| Worker | `worker@agridash.test` | `Worker@1234` |

Workers can view the dashboard and update the status of tasks assigned to them; admins and managers can create, edit, and delete everything.

## Local development (without Docker)

Prerequisites: Node.js 20+, npm 10+, and a running MongoDB (e.g. `docker run -p 27017:27017 mongo:7`).

```bash
# 1. backend
cd backend
cp .env.example .env        # adjust MONGODB_URI / JWT_SECRET
npm install
npm run seed                # optional demo data
npm run dev                 # API on http://localhost:5000

# 2. frontend (new terminal)
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000/api
npm install
npm run dev                 # app on http://localhost:5173 (proxies /api to :5000)
```

## Environment variables

Root `.env` (used by Docker Compose — the single file needed for Docker): `MONGO_ROOT_USER`, `MONGO_ROOT_PASSWORD`, `APP_PORT`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `CORS_ORIGIN`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `LOG_LEVEL`.

Backend `.env` (local development only, see `backend/.env.example`): `PORT`, `NODE_ENV`, `MONGODB_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `BCRYPT_SALT_ROUNDS`, `CORS_ORIGIN`, `RATE_LIMIT_WINDOW_MS`, `RATE_LIMIT_MAX`, `AUTH_RATE_LIMIT_MAX`, `LOG_LEVEL`.

Frontend build arg: `VITE_API_URL` (defaults to `/api`, which nginx proxies to the backend).

## API

All `/api/*` routes except `POST /api/auth/login` and `POST /api/auth/register` require `Authorization: Bearer <token>`. Role-based access is enforced server-side (`admin`, `manager`, `worker`). Full endpoint documentation with examples is in [`docs/API.md`](docs/API.md).

| Area | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `GET /api/auth/users`, `PATCH /api/auth/users/:id/role` |
| Fields | `GET/POST /api/fields`, `GET/PUT/DELETE /api/fields/:id` |
| Crops | `GET/POST /api/crops`, `GET/PUT/DELETE /api/crops/:id` |
| Labor | `GET/POST /api/workers`, `GET/PUT/DELETE /api/workers/:id`, `GET /api/workers/attendance/all`, `POST /api/workers/:id/attendance`, `GET /api/workers/:id/attendance` |
| Equipment | `GET/POST /api/equipment`, `GET/PUT/DELETE /api/equipment/:id` |
| Expenses | `GET/POST /api/expenses`, `GET /api/expenses/summary`, `GET/PUT/DELETE /api/expenses/:id` |
| Tasks | `GET/POST /api/tasks`, `GET/PUT/DELETE /api/tasks/:id`, `PATCH /api/tasks/:id/status` |
| Dashboard | `GET /api/dashboard/overview` |
| Reports | `GET /api/reports/crop-production`, `/field-performance`, `/labor-costs`, `/profit-loss` |

## Security

- Passwords hashed with bcrypt (cost 12); JWT (7-day expiry) sent as a Bearer token.
- `helmet` security headers, CORS allow-list, JSON payload size limit.
- Rate limiting: 100 req / 15 min on `/api`, stricter limit on `/api/auth`.
- express-validator chains on every write route plus Mongoose schema validation.
- Central error handler with consistent `{ success, message, details }` responses; winston + morgan logging.

## Accessibility & usability

- Semantic HTML, labelled form fields, `role="dialog"` modals with ESC/backdrop close and focus-visible rings.
- Fully responsive from 360 px phones to desktop; sidebar collapses to a drawer on mobile.
- High-contrast agricultural green theme; tables scroll horizontally on small screens.

## Scripts

| Location | Command | Description |
| --- | --- | --- |
| `backend` | `npm start` / `npm run dev` | Start API (with nodemon in dev) |
| `backend` | `npm run seed` | Seed demo data |
| `frontend` | `npm run dev` / `npm run build` | Dev server / production build |
| root | `docker compose up --build -d` | Full stack |
| root | `docker compose down -v` | Stop and wipe data |
