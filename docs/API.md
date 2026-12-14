# AgriDash REST API

Base URL: `http://localhost:5000/api` (local) or `http://localhost/api` (Docker, via nginx).

All responses use the shape `{ success: boolean, ... }`. Errors return
`{ success: false, message: string, details?: [{ field, message }] }` with an appropriate HTTP status.

## Authentication

`POST /api/auth/login` returns `{ success, data: { token, user } }`. Send the token on every other request:

```
Authorization: Bearer <token>
```

Rate limits: 10 requests / 15 min on `/api/auth/*`, 100 requests / 15 min on the rest of `/api`.

### Roles

| Role | Capabilities |
| --- | --- |
| `admin` | Everything, including user role management |
| `manager` | Create / edit / delete fields, crops, workers, equipment, expenses, tasks; view all reports |
| `worker` | Read everything; change status of tasks assigned to their linked worker profile |

Public sign-up (`POST /api/auth/register`) always creates a `worker` account. Admins promote users with `PATCH /api/auth/users/:id/role`.

## Auth

| Method | Endpoint | Auth | Body |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | public | `{ name, email, password (min 8) }` |
| POST | `/api/auth/login` | public | `{ email, password }` → `{ token, user }` |
| GET | `/api/auth/me` | any role | — |
| GET | `/api/auth/users` | admin | — |
| PATCH | `/api/auth/users/:id/role` | admin | `{ role: "admin" \| "manager" \| "worker" }` |

## Resource endpoints (all require a token)

Each resource supports the same CRUD pattern. `GET /` accepts `?page`, `?limit`, `?sort`, `?search`, plus exact-match filters on schema fields (e.g. `?status=Active`, `?field=<id>`).

| Resource | Base | Extra filters on list |
| --- | --- | --- |
| Fields | `/api/fields` | `status`, `soilType`, `irrigationType` |
| Crops | `/api/crops` | `status`, `growthStage`, `field` |
| Workers | `/api/workers` | `status` |
| Equipment | `/api/equipment` | `status`, `type` |
| Expenses | `/api/expenses` | `category`, `field`, `crop` |
| Tasks | `/api/tasks` | `status`, `type`, `assignedTo`, `field` |

```
GET    /api/<resource>          list (paginated)
GET    /api/<resource>/:id      one
POST   /api/<resource>          create        (admin, manager)
PUT    /api/<resource>/:id      replace       (admin, manager)
DELETE /api/<resource>/:id      delete        (admin, manager)
```

### Field body

```json
{ "name": "North Field", "location": "North Block", "areaHectares": 4.5,
  "soilType": "Loamy", "irrigationType": "Drip", "status": "Active", "notes": "" }
```

Enums — soilType: `Loamy, Clay, Sandy, Silty, Peaty, Chalky, Alluvial, Other` · irrigationType: `Drip, Sprinkler, Flood, Center Pivot, Rain-fed, None, Other` · status: `Active, Fallow, Preparing, Retired`

### Crop body

```json
{ "name": "Tomato", "variety": "Arka Rakshak", "field": "<fieldId>",
  "plantingDate": "2026-10-01", "expectedHarvestDate": "2027-01-20",
  "growthStage": "Fruiting", "status": "Growing",
  "expectedYieldKg": 8000, "actualYieldKg": null, "salePricePerKg": 24 }
```

growthStage: `Seed, Germination, Vegetative, Flowering, Fruiting, Ripening, Harvested, Failed` · status: `Planned, Growing, Ready, Harvested, Failed`

### Worker body

```json
{ "name": "Ravi Kumar", "position": "Field Supervisor", "phone": "+91...",
  "wagePerDay": 650, "hireDate": "2025-01-01", "status": "Active", "user": null }
```

### Attendance

```
GET  /api/workers/attendance/all?worker=<id>&from=2026-01-01&to=2026-12-31&limit=100
POST /api/workers/:id/attendance   { date, status: "Present|Half-day|Absent|Leave", hours, notes }   (upsert per worker/day; admin, manager)
GET  /api/workers/:id/attendance
```

### Equipment body

```json
{ "name": "John Deere 5050D", "type": "Tractor", "serialNumber": "JD-1",
  "purchaseDate": "2023-05-01", "status": "Available",
  "lastMaintenanceDate": "2026-11-14", "nextMaintenanceDate": "2027-01-13", "fuelUsedLiters": 320 }
```

type: `Tractor, Harvester, Plough, Sprayer, Seeder, Irrigation Pump, Trailer, Mower, Other` · status: `Available, In Use, Under Maintenance, Retired`

### Expense body

```json
{ "category": "Fertilizer", "amount": 9800, "date": "2026-12-10",
  "description": "NPK 19:19:19, 4 bags", "field": "<fieldId>", "crop": "<cropId>" }
```

category: `Seeds, Fertilizer, Pesticide, Irrigation, Labor, Equipment, Fuel, Transport, Other`

Also: `GET /api/expenses/summary?from=&to=` → `{ total, count, byCategory: [{ category, total, count }] }`

### Task body

```json
{ "title": "Irrigate tomato plot", "type": "Irrigation", "field": "<id>", "crop": "<id>",
  "assignedTo": "<workerId>", "dueDate": "2026-12-15", "status": "Pending", "priority": "High" }
```

type: `Planting, Irrigation, Fertilization, Pest Control, Harvesting, Maintenance, Other` · status: `Pending, In Progress, Completed, Cancelled` · priority: `Low, Medium, High, Urgent`

Also: `PATCH /api/tasks/:id/status` `{ status }` — workers may only update their own assigned tasks to `In Progress` / `Completed`.

## Dashboard & reports

| Method | Endpoint | Returns |
| --- | --- | --- |
| GET | `/api/dashboard/overview` | `totals`, `upcomingTasks`, `upcomingHarvests`, `expensesByCategory`, `cropsByStage`, `monthlyExpenses` (last 6 months), `recentExpenses` |
| GET | `/api/reports/crop-production` | per-crop: `crops`, `harvested`, `totalYieldKg`, `expectedYieldKg`, `revenue` |
| GET | `/api/reports/field-performance` | per-field: `areaHectares`, `crops`, `totalYieldKg`, `expenses` |
| GET | `/api/reports/labor-costs?from=&to=` | `{ total, monthly: [{ month, cost, days }], records }` |
| GET | `/api/reports/profit-loss?from=&to=` | `{ totals, monthly: [{ month, revenue, expense, profit }] }` |

## Health

`GET /api/health` → `{ status: "ok", database: "connected", timestamp }` (no auth).

## Example

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@agridash.test","password":"Admin@1234"}' | node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>console.log(JSON.parse(s).data.token))")

# List fields
curl -H "Authorization: Bearer $TOKEN" "http://localhost:5000/api/fields?search=north"

# Create an expense
curl -X POST http://localhost:5000/api/expenses -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"category":"Fuel","amount":1500,"date":"2026-12-14","description":"Diesel for pump"}'
```
