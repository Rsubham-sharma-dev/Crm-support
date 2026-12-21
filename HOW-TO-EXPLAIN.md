# How to explain this project (say it in your own words)

## 30-second intro
"This is an internal customer-support CRM. Staff see support tickets,
assign them to agents, reply to customers, and track status and priority.
Backend is Node + TypeScript + Express with PostgreSQL using plain SQL.
Frontend is React + TypeScript. No ORM and no UI library, so I can
explain every query and every component."

## Request flow (one ticket list load)
Browser → `api.ts` fetch → Express route in `routes/tickets.ts` →
validation → parameterized SQL through the pool → rows back as JSON →
React state → table re-renders.

## Backend files
- `server.ts` — checks DB first (fail fast), then starts listening.
  "If the password is wrong, it crashes at boot, not on first request."
- `app.ts` — builds the app: cors, json parser, mounts routers,
  error handler last.
- `db.ts` — one connection pool reused by all requests.
- `types.ts` — interfaces + union types.
  "Make invalid states unrepresentable: status can only be 4 strings."
- `routes/*.ts` — one file per resource, plain if-validation,
  status codes 200/201/400/404/409/500.
- `middleware/errorHandler.ts` — one place formats all errors;
  duplicate email (23505) becomes 409.
- `db/init.ts` — schema + seed, safe to re-run.

## SQL you must be able to explain
1. JOIN: "Ticket stores only customer_id, JOIN brings the name.
   LEFT JOIN for agent because a ticket can be unassigned."
2. Parameterized query: "Values go separately as $1, $2 and are never
   parsed as SQL, so injection is impossible."
3. Filter trick: "($1 IS NULL OR status = $1) — no filter sent means
   skip it, so one query handles every filter combination."
4. GROUP BY stats: "Count tickets per status in SQL, shape it in JS.
   COUNT returns a string, so I convert with Number()."
5. CASCADE vs SET NULL: "Delete a customer, their tickets go too.
   Delete an agent, tickets stay but become unassigned."
6. CHECK + UNIQUE: "App validation gives good errors, DB constraints
   give guarantees. Types vanish at runtime, so both layers matter."
7. RETURNING *: "Insert/update returns the saved row in the same query."
8. Route order: "/stats is defined before /:id, else 'stats' is read
   as an id."

## Frontend files
- `App.tsx` — parent owns data + filters, passes props down,
  callbacks come back up. Search is debounced 250ms.
- `api.ts` — all fetch calls in one file, generic `request<T>()`.
- Components: Sidebar, StatsCards, TicketTable, TicketDrawer,
  TicketForm, CustomersPage, AgentsPage. Each does one job.
- `styles.css` — plain CSS, dark sidebar like Linear/Intercom.

## Auth (JWT + sessions + roles)
- "Passwords are stored as bcrypt hashes with 10 salt rounds — slow on
  purpose. Login compares hashes; the plain password is never stored."
- "On login I sign a JWT (user id, role, session id) and set it as an
  httpOnly cookie, so JavaScript cannot read it — that blocks XSS theft.
  API clients can also send it as a Bearer token."
- "Pure JWT cannot be revoked before expiry, so I also keep a sessions
  table: one row per login. Every request checks the JWT signature AND
  that the session row still exists. Logout deletes the row, so the
  token dies instantly. Users can see and revoke their devices."
- "Roles: superadmin, admin, sales_agent. requireAuth checks login,
  requireRole checks permission. Sales agents cannot delete — the UI
  hides the button AND the API returns 403, because hiding a button is
  not security."
- "Login returns the same error for wrong email and wrong password, so
  attackers cannot discover which emails exist."
- "Comment author comes from the token, not the request body, so nobody
  can post pretending to be someone else."
- Seed accounts: superadmin@example.com / admin@example.com /
  salesagent@example.com, password password123 (hashed in DB).

## If they ask "what would you add next?"
Pagination, ticket activity log, email notifications, refresh tokens,
rate limiting on login, tests for the routes, deploy backend + DB.
