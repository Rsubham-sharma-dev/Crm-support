# Study Guide — Customer Support CRM

Written for explaining this project in an interview when you are new to
TypeScript and SQL. Read it once fully, then keep it open while you
practise rebuilding the project.
 admin@support.com / Admin123!, manager@support.com / Manager123!, and priya@support.com / Agent123!
**Contents**

1. What is a customer support CRM?
2. Architecture + request flow
3. File by file
4. TypeScript notes (for a JavaScript dev)
5. SQL / PostgreSQL notes
6. API reference
7. How to run it
8. The 1.5-hour plan + 3-minute demo script
9. Likely interviewer questions

---

## 1. What is a customer support CRM?

CRM = **Customer Relationship Management**. A *customer support* CRM is
the tool a support team uses to handle customer problems. Think of
Zendesk, Freshdesk, or Intercom — this project is a tiny version of those.

The core idea: every customer problem becomes a **ticket**. Instead of
problems getting lost in email inboxes, each ticket has an owner, a
status, and a priority, and the whole conversation is stored on it.

### The 4 entities (3 core + comments)

| Entity | Who/what | Example |
|---|---|---|
| **Customer** | The person/company with a problem | Ravi Kumar from Acme Tech |
| **Agent** | Support team member who solves problems | Priya Nair |
| **Ticket** | One problem a customer reported | "Cannot log in after password reset" |
| **Comment** | One message in the conversation on a ticket | Priya: "Can you clear your cache?" |

Relationships:

- One customer can have **many tickets**.
- One agent can be assigned **many tickets** (a ticket has at most one agent, or none yet).
- One ticket can have **many comments**.

### Ticket lifecycle

```
open  →  in_progress  →  resolved  →  closed
```

- **open** — just created, nobody is working on it yet.
- **in_progress** — an agent picked it up.
- **resolved** — agent fixed it, waiting for the customer to confirm.
- **closed** — done, no more replies expected.

Every ticket also has a **priority**: `low`, `medium`, `high`, `urgent`
— so the team fixes "charged twice" before "dark mode request".

That is the whole domain. If the interviewer asks "what did you build?",
say: *"Customers raise tickets, agents get assigned and reply with
comments, and tickets move through open → in progress → resolved →
closed, with priorities and search/filter on top."*

---

## 2. Architecture + request flow

```
┌─────────────────┐   HTTP/JSON    ┌──────────────────┐   SQL    ┌────────────┐
│  React frontend │ ─────────────► │  Express API     │ ───────► │ PostgreSQL │
│  localhost:5173 │ ◄───────────── │  localhost:4000  │ ◄─────── │ port 5432  │
│  (Vite)         │                │  (TypeScript)    │          │            │
└─────────────────┘                └──────────────────┘          └────────────┘
```

Three separate pieces:

- **Frontend** (React) only displays data and sends requests. It never
  talks to the database directly.
- **Backend** (Express) is the only thing that talks to the database.
  It validates input and runs SQL.
- **Database** (PostgreSQL) stores everything in tables.

### Request flow example: changing a ticket's status

1. You pick "In Progress" in the dropdown in `TicketDetail.tsx`.
2. It calls `onUpdate({ status: 'in_progress' })`, which is
   `handleUpdateTicket` in `App.tsx`.
3. That calls `updateTicket(id, changes)` in `frontend/src/api.ts`.
4. `api.ts` does `fetch('http://localhost:4000/api/tickets/1', { method: 'PUT', body: ... })`.
5. Express matches the route in `backend/src/routes/tickets.ts`
   (`PUT /:id`), validates the status value, and runs an `UPDATE` query.
6. PostgreSQL updates the row and returns it (`RETURNING *`).
7. Express sends the updated ticket back as JSON.
8. React re-fetches the ticket + list + stats, state changes, and the
   page re-renders with the new badge colour.

One sentence version for the interview: *"React calls the REST API with
fetch, Express validates and runs parameterized SQL through a pg Pool,
and returns JSON."*

---

## 3. File by file

### Root

| File | What it does |
|---|---|
| `docker-compose.yml` | Runs PostgreSQL 16 in Docker (db `crm`, user/password `postgres`, port 5432, data kept in a volume so it survives restarts). |
| `README.md` | Run instructions + API summary. |
| `STUDY_GUIDE.md` | This file. |

### Backend

**`backend/package.json`** — dependencies and scripts.
Runtime deps are only four: `express` (web framework), `pg`
(PostgreSQL driver), `cors` (allow the React page on another port to
call the API), `dotenv` (read `.env`). Dev deps: `typescript`, `tsx`
(run TypeScript directly with auto-restart), and `@types/*` packages
that give TypeScript the type definitions for those libraries.
Scripts: `dev` (tsx watch), `build` (tsc → `dist/`), `start`
(node dist/server.js), `db:init` (create tables + seed).

**`backend/tsconfig.json`** — TypeScript compiler settings (explained
in section 4).

**`backend/.env.example`** — template for `DATABASE_URL` and `PORT`.
Copy to `.env`. Real secrets go in `.env`, which is git-ignored.

**`backend/src/server.ts`** — 8 lines. Imports the app and calls
`app.listen(PORT)`. Nothing else.

**`backend/src/app.ts`** — builds the Express app: `cors()` middleware,
`express.json()` (parses JSON bodies into `req.body`), mounts the four
routers (`/api/stats`, `/api/customers`, `/api/tickets`, `/api/agents`),
a 404 handler for unknown URLs, and the error handler **last**.
*Why split app.ts and server.ts?* So tests can import the app without
starting a server. Common interview talking point.

**`backend/src/db.ts`** — creates one shared `Pool` from `pg` using
`DATABASE_URL`. A pool keeps a few connections open and reuses them
instead of connecting fresh on every request. Every route imports this
same `pool`.

**`backend/src/types.ts`** — the shared shapes: `Customer`, `Agent`,
`Ticket`, `Comment` interfaces, plus `TicketStatus` and
`TicketPriority` union types. This is the "contract" for what data
looks like.

**`backend/src/middleware/errorHandler.ts`** — one central place for
errors. Routes wrap their code in `try/catch` and call `next(err)`;
Express jumps here. It turns Postgres errors into friendly responses:
code `23505` (unique violation, e.g. duplicate email) → 400,
`23503` (foreign key violation, e.g. ticket for a customer that does
not exist) → 400, anything else → 500.

**`backend/src/routes/customers.ts`** — full CRUD for customers.
List supports `?search=` (matches name/email/company with `ILIKE`).
`GET /:id` returns the customer **plus** their tickets. POST/PUT do
simple `if`-check validation and return 400 with a clear message.

**`backend/src/routes/tickets.ts`** — the biggest file. Ticket CRUD,
comments, and stats:
- `GET /` builds its `WHERE` clause step by step so `status`,
  `priority`, and `search` filters can combine, and JOINs in customer
  and agent names.
- `statsRouter` (`GET /api/stats`) counts tickets per status in one
  query using `COUNT(*) FILTER (WHERE ...)`.
- `PUT /:id` updates only the fields sent, using SQL `COALESCE`.
  `agent_id` is handled specially so sending `null` unassigns.
- `POST /:id/comments` checks the ticket exists first (clean 404),
  then inserts the comment.

**`backend/src/routes/agents.ts`** — just `GET /api/agents`, used for
the "Assigned to" dropdown.

**`backend/src/db/init.ts`** — run once with `npm run db:init`. Drops
the tables if they exist, recreates them (this is the schema), and
inserts seed data: 3 agents, 5 customers, 8 tickets, 6 comments.
Safe to re-run whenever you want a clean start.

### Frontend

**`frontend/package.json`** — React 18 + Vite. `dev` starts Vite on
port 5173, `build` type-checks then bundles.

**`frontend/vite.config.ts`** — tells Vite to use the React plugin.
**`frontend/index.html`** — the single HTML page; React renders into
`<div id="root">`. **`frontend/src/main.tsx`** — entry point, renders
`<App />`.

**`frontend/src/types.ts`** — same interfaces as the backend (separate
project, so it needs its own copy), plus `TicketDetail` (ticket +
comments) and `Stats`.

**`frontend/src/api.ts`** — every `fetch()` call in one file.
Components never call `fetch` directly; they call functions like
`getTickets(status, search)`. One small generic helper `request<T>()`
handles JSON parsing and turns `{ error: "..." }` responses into thrown
errors.

**`frontend/src/App.tsx`** — the page and all the state: stats,
tickets, customers, agents, selected ticket, filter, search, loading,
error. `loadAll()` fetches everything in parallel with `Promise.all`;
`useEffect` runs it on load and whenever filter/search changes. After
any change it re-fetches, so the screen always matches the database.

**`frontend/src/components/TicketList.tsx`** — renders ticket cards
with coloured status/priority badges; clicking one selects it. Also
exports `prettyLabel()` (`in_progress` → `In Progress`).

**`frontend/src/components/TicketDetail.tsx`** — the right panel:
description, customer, status dropdown, agent-assign dropdown,
comments thread, and the add-comment form. It receives data via props
and reports actions up via callback props (`onUpdate`, `onAddComment`).

**`frontend/src/components/Forms.tsx`** — `NewTicketForm` (customer
dropdown, title, description, priority) and `NewCustomerForm`. Each
keeps its inputs in `useState` and calls a prop function on submit.

**`frontend/src/styles.css`** — all styling, plain CSS. Badge colours
come from classes like `.status-open` and `.priority-urgent`, built
from the ticket's values in the components.

---

## 4. TypeScript notes (for a JavaScript dev)

**The one-line idea:** TypeScript is JavaScript + type annotations.
The annotations are checked while you write code and are then *removed*
when compiled — the running code is plain JavaScript. Types exist to
catch mistakes early (typo in a field name, passing a string where a
number belongs) instead of at runtime in front of a user.

Every example below is from this codebase.

### Type annotations

You write `: type` after a variable or parameter:

```ts
const PORT = process.env.PORT || 4000;      // TS infers the type here
const conditions: string[] = [];            // array of strings (tickets.ts)
const [tickets, setTickets] = useState<Ticket[]>([]);  // state holds Ticket[]
```

When the type is obvious from the value, TS **infers** it and you write
nothing. You annotate when it cannot infer (empty array, function
parameters, state that starts as `null`).

### Interfaces — describing object shapes

```ts
export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  created_at: string;
}
```

Now anywhere a `Customer` is expected, TS checks the fields. Writing
`customer.emial` (typo) is an instant red underline, not a silent
`undefined` bug. Interfaces produce **no runtime code** — they are
purely for checking.

`interface TicketDetail extends Ticket { comments: Comment[] }` means
"everything in Ticket, plus a comments array".

### Union types — only these values allowed

```ts
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
```

A `TicketStatus` can *only* be one of those four strings. Assigning
`status = 'banana'` will not compile. This is how we model
status/priority safely without enums. The `|` reads as "or":
`string | null` means "text, or no value".

### Optional fields with `?`

```ts
customer_name?: string;   // may be present, may be absent
```

Used for fields that only exist on some responses (JOIN results), and
for request bodies where fields are optional (`priority?: string`).

### Arrays of types

`Ticket[]` = array of tickets, `string[]` = array of strings. In
`api.ts`, `request<Ticket[]>` means "this returns a list of tickets".

### Function types and props

In React components, props are described with an interface, including
callback functions:

```ts
interface Props {
  tickets: Ticket[];
  selectedId: number | null;
  onSelect: (id: number) => void;   // a function taking a number, returning nothing
}
```

### Express types: Request, Response, NextFunction

```ts
customersRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
```

These come from `@types/express`. They give you autocomplete for
`req.query`, `req.params`, `req.body`, `res.json()`, `res.status()`,
and catch mistakes like `res.josn()`.

### Generics — `<T>` placeholders

A generic lets a function work with many types while staying checked.
Two places in this code:

```ts
// pg: "the rows coming back are Customer objects"
const result = await pool.query<Customer>('SELECT * FROM customers ...');
result.rows[0].email;   // TS knows this exists

// api.ts: caller says what it expects back
async function request<T>(path: string, options?: RequestInit): Promise<T>
return request<Ticket[]>('/api/tickets');   // T = Ticket[]
```

Read `<T>` as "fill in the type when calling". `Promise<T>` means "a
promise that resolves to a T".

### `as` casts — "trust me, I know the type"

```ts
const search = (req.query.search as string) || '';
return data as T;
```

Query params can be string/array/object in Express's types; we know we
only send a plain string, so we cast. Use sparingly — a cast switches
off checking for that value.

### tsconfig.json basics

```json
{
  "compilerOptions": {
    "target": "ES2022",          // which JS version to output
    "module": "commonjs",        // require/module.exports (Node backend)
    "outDir": "dist",            // compiled JS goes here
    "rootDir": "src",            // source lives here
    "strict": true,              // all strict checks ON (recommended)
    "esModuleInterop": true,     // allows `import express from 'express'`
    "skipLibCheck": true         // don't type-check node_modules (faster)
  },
  "include": ["src"]
}
```

The frontend tsconfig differs mainly in `"jsx": "react-jsx"` (allows
JSX in .tsx files) and `"moduleResolution": "bundler"` (Vite style
imports).

### tsx vs tsc

- **`tsc`** = the TypeScript compiler. `npm run build` turns `src/*.ts`
  into `dist/*.js`, which plain `node` runs (`npm start`).
- **`tsx`** = a dev runner. `npm run dev` runs TypeScript files
  directly with auto-restart on save — no build step while developing.
  It does not type-check; your editor + `npm run build` do that.

### Why TypeScript at all? (interview answer)

*"It catches a whole class of bugs at write-time — wrong field names,
wrong argument types, forgetting a null check — and makes refactoring
safer because the compiler lists everything that broke. The cost is a
bit more code up front, which pays off as the project grows. Types are
erased at compile time, so there's no runtime cost."*

### Common beginner errors

- **"Parameter 'x' implicitly has an 'any' type"** — you wrote a
  function parameter without a type and TS cannot infer it. Add
  `: string` (or the right type). `any` means "no checking", and
  `strict` mode forbids *accidental* any.
- **"Object is possibly 'null' / 'undefined'"** — e.g. `stats.open`
  when `stats` can be `null`. Fix by checking first, or optional
  chaining: `stats?.open ?? '-'` (used in App.tsx). `?.` means "if
  null/undefined, stop and give undefined"; `??` gives a fallback.
- **"Property 'x' does not exist on type..."** — typo, or the field
  really is not on that interface. Check `types.ts`.
- **`req.params.id` is a string** — URL params are always strings.
  Convert with `Number(req.params.id)` before using as an id (done in
  every route here).
- **Forgetting `@types/...`** — a JS library without types gives
  "Could not find a declaration file". Install its `@types` package as
  a dev dependency.

---

## 5. SQL / PostgreSQL notes

### Tables, rows, columns

A table is like a spreadsheet: columns are fields, each row is one
record. Our four tables (full schema in `backend/src/db/init.ts`):

```
customers (id, name, email, phone, company, created_at)
agents    (id, name, email)
tickets   (id, customer_id, agent_id, title, description, status, priority, created_at, updated_at)
comments  (id, ticket_id, author_name, message, created_at)
```

### Primary key (PK) and SERIAL

`id SERIAL PRIMARY KEY` — `SERIAL` auto-generates 1, 2, 3, ... for new
rows; `PRIMARY KEY` means the id uniquely identifies the row and can
never be empty or duplicated.

### Foreign keys (FK) — linking tables

```sql
customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE
```

This says: `tickets.customer_id` must be the id of a real customer.
The database itself rejects a ticket pointing at customer 99999 — you
cannot create broken links even with buggy code. `ON DELETE CASCADE`
means deleting a customer automatically deletes their tickets (and
their comments). For `agent_id` we used `ON DELETE SET NULL` instead:
if an agent leaves, their tickets become unassigned rather than
disappearing.

### Constraints: NOT NULL, UNIQUE, CHECK, DEFAULT

- `NOT NULL` — field is required.
- `email VARCHAR(150) UNIQUE` — no two customers share an email.
- `CHECK (status IN ('open', ...))` — only those values allowed, the
  database-level twin of the TypeScript union type.
- `DEFAULT 'open'` / `DEFAULT NOW()` — value used when none is given.

Validation happens at **two levels**: friendly `if` checks in the API
(clear 400 messages) and constraints in the database (last line of
defence). Good interview point.

### JOIN — combining tables in one query

A ticket row only stores `customer_id = 1`, but the UI needs the name
"Ravi Kumar". A JOIN stitches tables together for the result:

```sql
SELECT t.*, c.name AS customer_name, a.name AS agent_name
FROM tickets t
JOIN customers c ON c.id = t.customer_id       -- match ticket to its customer
LEFT JOIN agents a ON a.id = t.agent_id        -- LEFT = keep ticket even if agent is NULL
```

- `JOIN` (inner): only rows that match on both sides. Every ticket has
  a customer, so inner join is right.
- `LEFT JOIN`: keep all left rows; missing matches become `NULL`.
  Needed for agents because a ticket may be unassigned.
- `AS customer_name` renames the column in the result — this is where
  `customer_name` in the `Ticket` interface comes from.

Without JOINs the frontend would need one extra request per ticket
just to show names (the "N+1 query" problem).

### Parameterized queries + SQL injection

**Never** build SQL by string-concatenating user input:

```ts
// DANGEROUS — do not do this
`SELECT * FROM customers WHERE email = '${email}'`
```

If `email` is `' OR '1'='1`, the query's meaning changes — that is
**SQL injection**. Instead we use placeholders:

```ts
await pool.query('SELECT * FROM customers WHERE email = $1', [email]);
```

The SQL and the values travel to Postgres separately; values can never
be interpreted as SQL. Every query in this project is parameterized,
including the dynamic filter builder in `GET /api/tickets` (it only
ever interpolates `$1`, `$2` placeholder numbers, never values).

### Other SQL used here

- `ILIKE` — case-insensitive `LIKE`. `%rav%` means "contains rav".
- `RETURNING *` — after INSERT/UPDATE, give back the full row
  (including generated id and timestamps) in the same query.
- `ORDER BY created_at DESC` — newest first.
- `COALESCE($1, title)` — "use $1 if it is not NULL, else keep the
  current title". This powers partial updates in `PUT /api/tickets/:id`.
- `COUNT(*) FILTER (WHERE status = 'open')` — count only matching
  rows; lets `/api/stats` get all numbers in one query. `::int` casts
  the count (which Postgres returns as a string-ish bigint) to a number.
- Timestamps: `created_at TIMESTAMP DEFAULT NOW()`; `updated_at` is set
  to `NOW()` on every ticket update.

---

## 6. API reference

Base URL: `http://localhost:4000`. All bodies and responses are JSON.
Errors look like `{ "error": "message" }` with status 400 (bad input),
404 (not found), or 500 (server error).

### Health & stats

| Method | Path | Response |
|---|---|---|
| GET | `/health` | `{ "status": "ok" }` |
| GET | `/api/stats` | `{ total_tickets, open, in_progress, resolved, closed, urgent_open, total_customers }` |

### Customers

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/customers?search=rav` | — | `Customer[]` (search matches name/email/company) |
| POST | `/api/customers` | `{ name, email, phone?, company? }` | 201 `Customer` |
| GET | `/api/customers/:id` | — | `Customer` + `tickets: Ticket[]` |
| PUT | `/api/customers/:id` | `{ name, email, phone?, company? }` | `Customer` |
| DELETE | `/api/customers/:id` | — | `{ message }` (tickets cascade-deleted) |

### Agents

| Method | Path | Response |
|---|---|---|
| GET | `/api/agents` | `Agent[]` |

### Tickets & comments

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/tickets?status=open&priority=high&search=login` | — | `Ticket[]` with `customer_name`, `agent_name` |
| POST | `/api/tickets` | `{ customer_id, title, description, priority?, agent_id? }` | 201 `Ticket` (status starts `open`) |
| GET | `/api/tickets/:id` | — | `Ticket` + `customer_email` + `comments: Comment[]` |
| PUT | `/api/tickets/:id` | any of `{ title, description, status, priority, agent_id }` | `Ticket`. Send `agent_id: null` to unassign |
| DELETE | `/api/tickets/:id` | — | `{ message }` |
| POST | `/api/tickets/:id/comments` | `{ author_name, message }` | 201 `Comment` |

Status codes used: **200** OK, **201** Created, **400** bad input
(missing field, invalid status, duplicate email), **404** not found,
**500** unexpected server error.

Quick manual test with curl:

```bash
curl http://localhost:4000/api/stats
curl "http://localhost:4000/api/tickets?status=open"
curl -X POST http://localhost:4000/api/tickets \
  -H "Content-Type: application/json" \
  -d '{"customer_id":1,"title":"Test issue","description":"Something broke","priority":"high"}'
```

---

## 7. How to run it

### With Docker (recommended)

```bash
# 1. Database (from project root)
docker compose up -d

# 2. Backend (new terminal)
cd backend
cp .env.example .env
npm install
npm run db:init     # create tables + sample data
npm run dev         # http://localhost:4000

# 3. Frontend (another terminal)
cd frontend
npm install
npm run dev         # http://localhost:5173
```

Verify: http://localhost:4000/health → `{"status":"ok"}`, then open
http://localhost:5173 and click around. `npm run db:init` resets the
data any time. Stop the database with `docker compose down`.

### Without Docker (local PostgreSQL)

1. Install PostgreSQL and make sure it is running.
2. Create the database: `createdb crm`
   (or in psql: `CREATE DATABASE crm;`)
3. Edit `backend/.env` to match your local user/password:
   `DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/crm`
4. Then the same backend/frontend steps as above.

### Common run problems

- **`ECONNREFUSED 127.0.0.1:5432`** — Postgres is not running.
  `docker compose up -d` first, give it a few seconds.
- **`password authentication failed`** — `.env` password does not match
  the database. For Docker it is `postgres`.
- **`relation "tickets" does not exist`** — you skipped `npm run db:init`.
- **Frontend loads but shows "Could not reach the API"** — backend is
  not running on port 4000.
- **Port already in use** — something else is on 4000/5173/5432. Stop it
  or change `PORT` in `backend/.env` (and `BASE_URL` in
  `frontend/src/api.ts` to match).

---

## 8. The 1.5-hour plan

The round is 90 minutes: backend is the requirement, React is a bonus.
Build in this order — each step leaves you with something working.

| Time | Do this |
|---|---|
| 0–10 min | **Setup.** `npm init`, install express/pg/cors/dotenv + typescript/tsx/@types, write tsconfig, `.env`, start Postgres (Docker), `db.ts` pool, `server.ts` + `app.ts` with `/health`. Confirm `/health` responds. |
| 10–25 min | **Schema + seed.** Write `db/init.ts`: customers, agents, tickets, comments tables + a few seed rows. Run it. If tables exist and seed data is in, the hardest setup risk is gone. |
| 25–45 min | **Customers CRUD + agents list.** Copy the route pattern (try/catch, validate, parameterized query, status codes). Test each endpoint with curl/Postman as you go. |
| 45–70 min | **Tickets.** List with JOIN + filters, create, get one + comments, update status/agent, delete, add comment, stats. This is the core of the app — protect this time. |
| 70–85 min | **React page (bonus).** Vite scaffold, `api.ts`, ticket list with badges + filter, detail panel with status dropdown + comments, create-ticket form. Plain CSS, keep it clean not fancy. |
| 85–90 min | **Final check + demo prep.** Restart everything once from scratch, click through the demo flow, make sure README run steps are accurate. |

Rules that save you:

- **Test as you build.** One curl after each endpoint. Debugging five
  untested endpoints at minute 80 is how rounds die.
- **Schema first, always.** Routes are easy once tables are right;
  changing tables late breaks everything.
- **Copy your own pattern.** Customers CRUD is the template; tickets is
  the same shape with a JOIN. Consistency also reads well to reviewers.
- **Commit/save checkpoints** if git is available, after each working
  stage.

### What to skip if time runs short

In this order (skip from the top):

1. Add-customer form in React (API endpoint still exists).
2. Search box (keep status filter — it demos better).
3. Stats cards (keep the `/api/stats` endpoint if already done).
4. Comments UI (keep the comments API).
5. Delete endpoints / customer update (least demo value).
6. **Never skip:** schema+seed, ticket create/list/update-status,
   validation + error responses, README run steps. A working core
   beats a broken everything.

If the backend is done early and React is risky, a clean API + good
curl demo still passes the stated requirement — React is explicitly a
bonus.

### 3-minute demo script

1. **(20s) What it is:** "A customer support CRM — customers raise
   tickets, agents are assigned, reply with comments, and tickets move
   open → in progress → resolved → closed. Express + TypeScript API,
   PostgreSQL with raw parameterized SQL, small React page."
2. **(60s) Show the UI:** stats cards, filter by Open, search "login",
   click the double-charge ticket (urgent, unassigned), assign it to an
   agent, move it to In Progress, add a comment. Watch stats update.
3. **(40s) Create flow:** add a customer, create a ticket for them —
   it appears selected, status open.
4. **(40s) Show the code briefly:** schema in `init.ts` (FKs, CHECK
   constraints), one route (validation → parameterized query →
   status codes), `types.ts` union types. Mention SQL injection safety.
5. **(20s) Close:** "With more time I'd add auth, pagination, and
   tests" (section 9 has the details).

---

## 9. Likely interviewer questions

**Why raw SQL instead of an ORM like Prisma?**
For a small app in limited time, raw SQL with the `pg` driver is
transparent — I can see and explain every query, there's no code
generation step, and JOINs/filters are straightforward. An ORM earns
its place in bigger codebases with many models and migrations. All
queries are parameterized, so injection safety doesn't depend on an ORM.

**How do you prevent SQL injection?**
Every value goes through placeholders (`$1`, `$2`) with the values
array passed separately to `pool.query`. User input is never
concatenated into the SQL string — even the dynamic ticket filter only
interpolates placeholder numbers.

**How does validation work?**
Two layers. API layer: simple `if` checks for required fields and
allowed status/priority values, returning 400 with a clear message.
Database layer: `NOT NULL`, `UNIQUE`, `CHECK`, and foreign keys, so
invalid data can't get in even if a route has a bug. Duplicate email
and bad foreign keys are caught centrally in the error middleware and
turned into 400s.

**Why is there no authentication?**
Deliberately out of scope for 90 minutes — the brief was the CRM core.
In production I'd add agent login with hashed passwords (bcrypt) and
JWT or session cookies, and record the comment author from the logged-in
agent instead of a free-text name. That's the first thing I'd add.

**What would you add with more time?**
Auth (above), pagination on ticket/customer lists (`LIMIT`/`OFFSET`),
indexes on `tickets(status)`, `tickets(customer_id)` and
`comments(ticket_id)` for larger data, automated tests (supertest
against the app — that's why app.ts and server.ts are split), request
logging, and email notifications when a ticket is assigned.

**Why split app.ts and server.ts?**
`app.ts` builds the Express app, `server.ts` only starts listening.
Tests can import the app without opening a port.

**What is a connection pool and why use one?**
Opening a Postgres connection per request is slow. A pool keeps a few
connections open and hands them out/reuses them across requests. The
whole app shares one pool from `db.ts`.

**How does the status filter work without building unsafe SQL?**
The route collects conditions and values in arrays — only adding a
condition when that filter is present — then joins conditions with
`AND`. Values always stay in the parameters array; only `$n`
placeholders enter the SQL text.

**What happens when you delete a customer?**
Their tickets and those tickets' comments are deleted automatically via
`ON DELETE CASCADE`. Deleting an agent instead sets `agent_id` to NULL
(`ON DELETE SET NULL`) so tickets survive unassigned. In a real product
I'd probably soft-delete (an `is_deleted` flag) to keep history.

**Why TypeScript over plain JavaScript?**
Compile-time checking of shapes and values — e.g. `TicketStatus` can
only be one of four strings, and `pool.query<Ticket>` tells me exactly
what fields rows have. Fewer runtime surprises, safer refactoring, no
runtime cost since types are erased.

**How would this scale / what breaks first?**
List endpoints return everything — add pagination first. Then indexes
for filter/search columns, and full-text search instead of `ILIKE`
for large ticket volumes. The API is stateless, so multiple instances
behind a load balancer work as-is; the pool size per instance needs
tuning against Postgres connection limits.

**How did you test it?**
Manually with curl against a seeded database: health, stats counts,
create customer/ticket, filters, comment, status update, assign/
unassign, delete, plus error cases (duplicate email → 400, missing
ticket → 404, invalid status → 400). Next step would be automated
supertest + a test database.

---

*Good luck. Build the core first, test as you go, and explain simply —
understanding your own code beats fancy code you can't explain.*
