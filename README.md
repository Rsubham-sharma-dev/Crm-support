# SupportDesk CRM

Internal customer-support CRM: staff manage customers, support tickets,
assignments and replies.

- **Backend:** Node.js + TypeScript + Express + PostgreSQL (plain SQL, no ORM)
- **Frontend:** React + TypeScript + Vite (plain CSS, no UI library)

## Quick start

Terminal 1 — backend:
```
cd backend
npm install
```
Put your Postgres password in `backend/.env`, create the database
(`createdb crm` or pgAdmin), then:
```
npm run db:init
npm run dev
```
Backend runs on http://localhost:4000 — check `/health`.

Terminal 2 — frontend:
```
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## Login accounts (seeded by db:init)
Password for all three: `password123` — stored only as a bcrypt hash.
- `superadmin@example.com` — full access, can create login users
- `admin@example.com` — manage tickets/customers, can delete
- `salesagent@example.com` — work tickets, cannot delete

Auth = JWT in an httpOnly cookie + a server-side `sessions` table.
Logout (or revoking a session) deletes the session row, so the token
stops working immediately. Set a real `JWT_SECRET` in `backend/.env`
before any real deployment, and change the seed passwords.

## What it does
- Login with roles (superadmin / admin / sales agent), sessions page
- Dashboard stats (total / open / in progress / resolved / urgent)
- Ticket list with search + status/priority filters (filtered in SQL)
- Ticket detail drawer: change status, priority, assignee; reply thread; delete
- Create tickets, add customers, add agents
- Customers table with search; agent cards with workload counts

## Design choices
- Plain SQL instead of an ORM: every query is visible and explainable.
- Parameterized queries (`$1`, `$2`) everywhere: no SQL injection.
- Validation in the API for clear errors + CHECK/UNIQUE constraints
  in the database as the final guarantee.
- Types shared between frontend and backend (`types.ts` in both).
