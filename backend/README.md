# CRM Backend

Node.js + TypeScript + Express + PostgreSQL. Plain SQL with the `pg`
library, no ORM, so every query is visible and explainable.

## Run
1. Create the database: `createdb crm` (or create it in pgAdmin)
2. Put your Postgres password in `.env` (DATABASE_URL)
3. `npm install`
4. `npm run db:init` — creates tables + sample data
5. `npm run dev` — http://localhost:4000 (check `/health`)

## Auth
- `POST /api/auth/login` — bcrypt password check, JWT cookie + session row
- `POST /api/auth/logout` — deletes the session, token dies instantly
- `GET  /api/auth/me` — current user
- `GET  /api/auth/sessions` · `DELETE /api/auth/sessions/:id` — devices
- `GET  /api/auth/users` (admins) · `POST /api/auth/users` (superadmin)
- All other `/api/*` routes require login. Deletes require admin role.
- Seeded logins (password `password123`, stored as bcrypt hash):
  superadmin@example.com, admin@example.com, salesagent@example.com

## Files
- `src/server.ts` — starts the server, checks DB first (fail fast)
- `src/app.ts` — builds the Express app: middleware + routes
- `src/db.ts` — one connection pool for the whole app
- `src/types.ts` — interfaces and union types
- `src/routes/auth.ts` — login/logout/sessions/users
- `src/middleware/auth.ts` — JWT + session check, role check
- `src/routes/customers.ts` — customer CRUD
- `src/routes/agents.ts` — list + add agents
- `src/routes/tickets.ts` — ticket CRUD, filters, stats, comments
- `src/middleware/errorHandler.ts` — one place that formats errors
- `src/db/init.ts` — schema + seed data

## API
- `GET    /api/tickets?status=&priority=&search=`
- `GET    /api/tickets/stats`
- `GET    /api/tickets/:id`
- `POST   /api/tickets`
- `PUT    /api/tickets/:id`
- `DELETE /api/tickets/:id`
- `GET    /api/tickets/:id/comments`
- `POST   /api/tickets/:id/comments`
- `GET    /api/customers` · `POST` · `PUT /:id` · `DELETE /:id`
- `GET    /api/agents` · `POST`
