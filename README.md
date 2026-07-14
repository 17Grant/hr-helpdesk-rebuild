# HR Helpdesk – Full-Stack Application

A production-ready HR helpdesk system with ML-powered ticket auto-categorization,
role-based access control (Employee / HR Agent / Admin), email notifications,
and admin analytics.

## Architecture

```
hr-helpdesk/
├── frontend/          # React 18 + TypeScript + Tailwind CSS + Shadcn-style UI
├── backend/           # Node.js + Express + TypeScript + PostgreSQL (Prisma ORM)
├── ml-service/        # Python FastAPI + scikit-learn (TF-IDF + Logistic Regression)
├── docs/              # OpenAPI spec + Postman collection
├── docker-compose.yml # Full-stack orchestration
└── .env.example       # Environment variable template
```

## Quick Start (Docker — recommended)

```bash
git clone <repo-url>
cd hr-helpdesk
cp .env.example .env       # Fill in SMTP credentials (optional for demo)
docker-compose up --build
```

Once all containers are healthy:

- Frontend: http://localhost:3000
- Backend API: http://localhost:4000
- Swagger docs: http://localhost:4000/api-docs
- ML service: http://localhost:5001

The backend automatically runs database migrations and seeds demo data on first start.

### Seed / Demo Credentials

| Role     | Email                  | Password    |
|----------|------------------------|-------------|
| Admin    | admin@company.com      | Admin@123   |
| HR Agent | agent1@company.com     | Agent@123   |
| Employee | emp1@company.com       | Emp@123     |

(Two additional agents and employees are also seeded: `agent2`/`agent3` and `emp2`/`emp3`, same passwords.)

---

## Manual Setup (without Docker)

### Prerequisites
- Node.js 20+
- Python 3.11+
- PostgreSQL 15+

### 1. Database

```bash
createdb hr_helpdesk
cp .env.example .env
# Edit DATABASE_URL and other values in .env
```

### 2. ML Service

fastapi>=0.104.0
uvicorn[standard]>=0.24.0
scikit-learn>=1.4.0
numpy>=1.24.0
pandas>=2.0.0
pydantic>=2.0.0
```

### 3. Backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy       # Creates tables
npx prisma db seed              # Seeds admin/agents/employees/categories
npm run dev                      # Starts API on :4000
```

### 4. Frontend

```bash
cd frontend
npm install
cp .env.example .env            # VITE_API_URL=/api (or http://localhost:4000/api)
npm run dev                      # Starts dev server on :3000
```

---

## Environment Variables

See `.env.example` for the full list. Key variables:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Secrets for signing access/refresh tokens (min 32 chars) |
| `JWT_EXPIRES_IN` / `JWT_REFRESH_EXPIRES_IN` | Token lifetimes (default `15m` / `7d`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `EMAIL_FROM` | SMTP configuration for notifications |
| `ML_SERVICE_URL` | URL of the ML microservice (default `http://localhost:5001`) |
| `ML_CONFIDENCE_THRESHOLD` | Minimum confidence (0–1) to auto-apply an ML category (default `0.6`) |
| `ML_ADMIN_ALERT_EMAIL` | Where to send alerts if the ML service is unreachable |
| `UPLOAD_DIR` / `MAX_FILE_SIZE_MB` | File attachment storage settings |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | Initial admin account |

> If SMTP credentials are not configured, the app still works — email sends are logged and skipped instead of failing.

---

## Role Permissions

| Feature | Employee | HR Agent | Admin |
|---|---|---|---|
| Create tickets | ✅ | ✅ | ✅ |
| View own tickets | ✅ | ✅ | ✅ |
| View all tickets | ❌ | Assigned only | ✅ |
| Change ticket status / resolve | ❌ | ✅ (own assigned) | ✅ |
| Reassign tickets | ❌ | ✅ | ✅ |
| Internal notes | ❌ | ✅ | ✅ |
| ML "Suggest Category" / apply suggestion | ❌ | ✅ | ✅ |
| Bulk-assign tickets | ❌ | ❌ | ✅ |
| Manage users | ❌ | ❌ | ✅ |
| Manage categories | ❌ | ❌ | ✅ |
| ML retrain / model status | ❌ | ❌ | ✅ |
| System settings (SMTP, ML threshold) | ❌ | ❌ | ✅ |
| Analytics & system logs | ❌ | ❌ | ✅ |

---

## How ML Auto-Categorization Works

1. An employee submits a ticket **without** selecting a category.
2. The backend calls the ML service `/predict` endpoint with the title + description.
3. **TF-IDF + Logistic Regression** returns the most likely category and a confidence score.
4. If confidence ≥ threshold (default `0.6`, configurable in Admin → Settings):
   - The category is auto-applied.
   - The ticket is auto-assigned to the HR agent with the fewest open/in-progress tickets (round-robin by workload).
   - Emails are sent to the agent and employee.
5. If confidence < threshold, the ticket stays **uncategorized** and shows the ML suggestion as a badge in the agent's "Uncategorized Tickets" queue — the agent can click "Apply" to accept it.
6. If the ML service is **down**, an alert email is sent to the admin and the ticket remains in the unassigned/uncategorized queue for manual handling.

### Retraining

Via **Admin → ML Settings**:
- "Retrain on Default Dataset" – retrains using `ml-service/data/training_data.csv` (100 labeled sample tickets across 7 categories).
- "Upload CSV & Retrain" – upload a custom CSV with `title,description,category` columns.

Or via CLI:
```bash
cd ml-service
python train.py --data path/to/new_data.csv --evaluate
```

---

## API Documentation

- **Swagger UI**: http://localhost:4000/api-docs (live, generated from route annotations)
- **OpenAPI spec**: [`docs/openapi.yaml`](docs/openapi.yaml)
- **Postman collection**: [`docs/postman_collection.json`](docs/postman_collection.json) — import into Postman/Insomnia. Run "Login (Admin)" first to populate `{{accessToken}}` automatically.

---

## Testing

```bash
# Backend (Jest) — auth/RBAC, JWT, email service, ML client, ticket controller
cd backend && npm test

# ML Service (pytest) — model training/prediction + FastAPI endpoints
cd ml-service && pip install -r requirements.txt && pytest

# Frontend type-check & build
cd frontend && npm run build
```

---

## Security Features

- JWT access tokens (15 min) + rotating refresh tokens (7 days), stored client-side and validated server-side
- bcrypt password hashing (cost factor 12)
- Role-based middleware on every protected route
- Rate limiting (100 req/min general, 20 req/15min on auth endpoints)
- Helmet.js security headers + CORS restricted to the frontend origin
- Input sanitization via `xss` on all user-submitted text (titles, descriptions, comments)
- SQL injection prevention via Prisma's parameterized queries
- File upload validation: type whitelist, size limit (default 5MB), unique filenames
- All sensitive actions (logins, ticket changes, user/category/settings changes, ML retrains) recorded in `system_logs` with user, IP, and timestamp

---

## Project Structure Highlights

- **`backend/prisma/schema.prisma`** – full data model (Users, Tickets, Categories, Comments, TicketHistory, SystemLog, RefreshToken, AppSettings)
- **`backend/prisma/seed.ts`** – seeds admin, 3 agents, 3 employees, 7 categories, and 3 sample tickets
- **`ml-service/model.py`** – `HRTicketClassifier`: TF-IDF (1–2 grams) + multinomial Logistic Regression, with save/load and train/predict
- **`ml-service/data/training_data.csv`** – 100 labeled sample tickets across Payroll, Leave, Benefits, Recruitment, Complaints, IT Support, General
- **`frontend/src/components/layout/AppLayout.tsx`** – responsive sidebar (collapsible on mobile) with role-specific navigation and dark/light mode toggle
- **`frontend/src/pages/agent/UncategorizedPage.tsx`** – ML suggestion badges with one-click "Apply" workflow
- **`frontend/src/pages/admin/AdminDashboard.tsx`** – analytics charts (tickets/day, by category, agent workload, avg. resolution time) via Recharts
