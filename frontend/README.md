# CRM Frontend

React + TypeScript + Vite, plain CSS (no UI library).

## Run
1. `npm install`
2. `npm run dev` — http://localhost:5173 (backend must run on port 4000)

## Files
- `src/App.tsx` — parent component, owns all data and filters
- `src/api.ts` — every backend call in one place
- `src/types.ts` — shapes shared with the backend
- `src/helpers.ts` — initials, avatar colours, date formatting
- `src/components/LoginPage.tsx` — login + demo account shortcuts
- `src/components/SessionsModal.tsx` — active sessions, revoke device
- `src/components/Sidebar.tsx` — left navigation + current user
- `src/components/StatsCards.tsx` — dashboard numbers (click to filter)
- `src/components/TicketTable.tsx` — ticket list table
- `src/components/TicketDrawer.tsx` — ticket detail, replies, delete
- `src/components/TicketForm.tsx` — new ticket modal
- `src/components/CustomersPage.tsx` — customers list + add form
- `src/components/AgentsPage.tsx` — agent cards with workload
- `src/styles.css` — all styling
