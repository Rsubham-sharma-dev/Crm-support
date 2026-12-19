# Customer Support CRM

A small support-ticket CRM built for a 1.5-hour interview round:
**Node.js + TypeScript + Express + PostgreSQL** API, with a simple
**React + TypeScript** page on top.

Customers raise tickets, support agents get assigned, reply with
comments, and move tickets through `open → in_progress → resolved → closed`.
The app includes authenticated admin, manager, and agent roles.

> New to TypeScript or SQL? Read **[STUDY_GUIDE.md](STUDY_GUIDE.md)** —
> it explains every file, the TypeScript used here, the SQL, and a
> plan for building this in 90 minutes.

## Project structure

```
customer-support-crm/
├── docker-compose.yml      # PostgreSQL 16 for local dev
├── STUDY_GUIDE.md          # file-by-file notes + TS/SQL study material
├── backend/
│   ├── .env.example        # copy to .env
│   └── src/
│       ├── server.ts       # starts the API (port 4000)
│       ├── app.ts          # builds the Express app, mounts routes
│       ├── db.ts           # PostgreSQL connection pool
│       ├── types.ts        # shared TypeScript interfaces
│       ├── middleware/
│       │   └── errorHandler.ts
│       ├── routes/
│       │   ├── customers.ts
│       │   ├── tickets.ts  # tickets, comments, stats
│       │   └── agents.ts
│       └── db/
│           └── init.ts     # creates tables + sample data
└── frontend/
    └── src/
        ├── App.tsx         # page layout + state
        ├── api.ts          # all fetch() calls
        ├── types.ts
        ├── styles.css      # plain CSS, no framework
        └── components/
            ├── TicketList.tsx
            ├── TicketDetail.tsx
            └── Forms.tsx   # new ticket + add customer
```

## How to run

You need **Node.js 18+** and **Docker** (only for the database).

### 1. Start PostgreSQL

```bash
docker compose up -d
```

This starts Postgres 16 on port `5432` with database `crm`,
user `postgres`, password `postgres`.

### 2. Start the backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:init   # creates tables + inserts sample data (safe to re-run)
npm run dev       # API on http://localhost:4000
```

Check it works: open http://localhost:4000/health — you should see
`{"status":"ok"}`.

### 3. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev       # page on http://localhost:5173
```

Open http://localhost:5173 and sign in with one of the seeded accounts:

| Role | Email | Password |
|---|---|---|
| Admin | `admin@support.com` | `Admin123!` |
| Manager | `manager@support.com` | `Manager123!` |
| Agent | `priya@support.com` | `Agent123!` |

The frontend proxies `/api` and `/health` to port 4000 in development. Set
`VITE_API_URL` only when deploying the frontend and API on separate origins.
Set a private, random `JWT_SECRET` in `backend/.env` before deployment.

The demo database initializer recreates its tables and demo data each time;
do not run it against a database containing data you need to keep.

## No Docker? Use a local PostgreSQL

If PostgreSQL is already installed on your machine:

```bash
createdb crm
```

Then edit `backend/.env` so `DATABASE_URL` matches your local setup,
for example:

```
DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/crm
```

Then run `npm run db:init` and `npm run dev` as above.

## API summary

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Is the API alive? |
| GET | `/api/stats` | Ticket counts for the dashboard |
| GET | `/api/customers?search=` | List / search customers |
| POST | `/api/customers` | Create customer |
| GET | `/api/customers/:id` | One customer + their tickets |
| PUT | `/api/customers/:id` | Update customer |
| DELETE | `/api/customers/:id` | Delete customer (and their tickets) |
| GET | `/api/agents` | List support agents |
| GET | `/api/tickets?status=&priority=&search=` | List / filter tickets |
| POST | `/api/tickets` | Create ticket |
| GET | `/api/tickets/:id` | One ticket + comments |
| PUT | `/api/tickets/:id` | Update status / priority / agent / title |
| DELETE | `/api/tickets/:id` | Delete ticket |
| POST | `/api/tickets/:id/comments` | Add a comment to a ticket |

Full details with request bodies are in STUDY_GUIDE.md.

## Useful commands

```bash
# backend
npm run dev      # run with auto-restart (tsx watch)
npm run build    # compile TypeScript to dist/
npm start        # run the compiled version
npm run db:init  # reset database to sample data

# frontend
npm run dev      # Vite dev server
npm run build    # type-check + production build
```
