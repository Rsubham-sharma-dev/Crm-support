import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { Ticket, Customer, Agent, Stats, User } from "./types";
import Sidebar, { View } from "./components/Sidebar";
import AnalyticsPage from "./components/AnalyticsPage";
import StatsCards from "./components/StatsCards";
import TicketTable from "./components/TicketTable";
import TicketDrawer from "./components/TicketDrawer";
import TicketForm from "./components/TicketForm";
import CustomersPage from "./components/CustomersPage";
import AgentsPage from "./components/AgentsPage";
import LoginPage from "./components/LoginPage";
import SessionsModal from "./components/SessionsModal";

// App is the parent. It owns all the data and passes it down to
// components as props. Components report changes back through callbacks.
export default function App() {
  const [view, setView] = useState<View>("tickets");

  // Auth state: null = logged out. On page load we ask the backend
  // "who am I?" — if the login cookie is still valid, we stay logged in.
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [showSessions, setShowSessions] = useState(false);

  useEffect(() => {
    api
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setCheckingAuth(false));
  }, []);

  async function handleLogout() {
    try {
      await api.logout(); // deletes the session row on the backend
    } catch {
      // Even if the call fails, clear local state.
    }
    setUser(null);
    setSelected(null);
  }

  const canDelete = user?.role === "superadmin" || user?.role === "admin";

  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");

  const [selected, setSelected] = useState<Ticket | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [customerAddSignal, setCustomerAddSignal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  function showToast(message: string) {
    setToast(message);
    setTimeout(() => setToast(""), 2600);
  }

  // Reload everything. Filters go to the backend as query parameters,
  // so the database does the filtering, not the browser.
  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set("status", statusFilter);
      if (priorityFilter) params.set("priority", priorityFilter);
      if (search.trim()) params.set("search", search.trim());
      const query = params.toString() ? `?${params.toString()}` : "";

      const [ticketData, customerData, agentData, statsData] = await Promise.all([
        api.getTickets(query),
        api.getCustomers(),
        api.getAgents(),
        api.getStats(),
      ]);
      setTickets(ticketData);
      setCustomers(customerData);
      setAgents(agentData);
      setStats(statsData);
      setError("");

      // Keep the open drawer in sync with fresh data
      setSelected((current) =>
        current ? ticketData.find((t) => t.id === current.id) ?? current : current
      );
    } catch (err: any) {
      if (err.message && err.message.includes("log in")) {
        setUser(null); // session expired or revoked
        return;
      }
      setError(
        err.message ||
          "Could not reach the backend. Is it running on http://localhost:4000 ?"
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, priorityFilter]);

  // Small delay on search so we do not call the API on every keystroke.
  // Only load data when logged in.
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(load, 250);
    return () => clearTimeout(timer);
  }, [load, user]);

  const headings: Record<View, { title: string; sub: string }> = {
    tickets: { title: "Inbox", sub: "Customer issues, assignments and replies" },
    customers: { title: "Customers", sub: "Manage your customer relationships and information." },
    agents: { title: "Team", sub: "Support agents and their workload" },
    analytics: { title: "Analytics", sub: "Ticket statistics and insights" },
  };

  // Cmd/Ctrl + K jumps to search, like Linear and Attio.
  const searchRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setView("tickets");
        searchRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const statusTabs = [
    { label: "All", value: "", count: stats?.total },
    { label: "Open", value: "open", count: stats?.open },
    { label: "In progress", value: "in_progress", count: stats?.in_progress },
    { label: "Resolved", value: "resolved", count: stats?.resolved },
    { label: "Closed", value: "closed", count: stats?.closed },
  ];

  if (checkingAuth) {
    return <div className="login-page"><p className="muted">Loading...</p></div>;
  }
  if (!user) {
    return <LoginPage onLoggedIn={setUser} />;
  }

  return (
    <div className="layout">
      <Sidebar
        view={view}
        onChange={setView}
        openCount={stats?.open ?? 0}
        user={user}
        onLogout={handleLogout}
        onShowSessions={() => setShowSessions(true)}
      />

      <main className="main">
        <header className="topbar">
          <div className="topbar-title">
            <h1>{headings[view].title}</h1>
            <p>{headings[view].sub}</p>
          </div>
          <div className="topbar-actions">
            {view === "tickets" && (
              <div className="search-box">
                <svg className="search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tickets"
                />
                <kbd>Ctrl K</kbd>
              </div>
            )}
            {view === "tickets" && (
              <button className="btn primary" onClick={() => setShowForm(true)}>
                New ticket
              </button>
            )}
            {view === "customers" && (
              <button
                className="btn primary customers-add-btn"
                onClick={() => setCustomerAddSignal((n) => n + 1)}
              >
                <svg className="btn-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add Customer
              </button>
            )}
          </div>
        </header>

        {error && (
          <div className="error-banner">
            <strong>Backend not reachable.</strong> {error} Start it with
            <code> cd backend && npm run dev</code>, then refresh.
          </div>
        )}

        {view === "tickets" && (
          <>
            <StatsCards stats={stats} onPickStatus={setStatusFilter} />

            <div className="filter-row">
              <div className="tabs">
                {statusTabs.map((tab) => (
                  <button
                    key={tab.label}
                    className={statusFilter === tab.value ? "tab active" : "tab"}
                    onClick={() => setStatusFilter(tab.value)}
                  >
                    {tab.label}
                    {tab.count !== undefined && <span className="tab-count">{tab.count}</span>}
                  </button>
                ))}
              </div>
              <div className="filter-right">
                <select
                  className="ghost-select"
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                >
                  <option value="">Any priority</option>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="urgent">Urgent</option>
                </select>
                {(search || statusFilter || priorityFilter) && (
                  <button
                    className="btn small"
                    onClick={() => {
                      setSearch("");
                      setStatusFilter("");
                      setPriorityFilter("");
                    }}
                  >
                    Clear filters
                  </button>
                )}
                <span className="muted">{tickets.length} shown</span>
              </div>
            </div>

            <TicketTable
              tickets={tickets}
              loading={loading}
              selectedId={selected?.id ?? null}
              onSelect={setSelected}
            />
          </>
        )}

        {view === "customers" && (
          <CustomersPage
            customers={customers}
            loading={loading}
            error={error}
            canDelete={canDelete}
            addSignal={customerAddSignal}
            onChanged={load}
            onRetry={load}
            showToast={showToast}
          />
        )}

        {view === "agents" && (
          <AgentsPage agents={agents} tickets={tickets} onChanged={load} showToast={showToast} />
        )}

        {view === "analytics" && <AnalyticsPage key={view} stats={stats} user={user} />}
      </main>

      {selected && (
        <TicketDrawer
          ticket={selected}
          agents={agents}
          canDelete={canDelete}
          onClose={() => setSelected(null)}
          onChanged={load}
          showToast={showToast}
        />
      )}

      {showForm && (
        <TicketForm
          customers={customers}
          agents={agents}
          onClose={() => setShowForm(false)}
          onCreated={load}
          showToast={showToast}
        />
      )}

      {showSessions && (
        <SessionsModal onClose={() => setShowSessions(false)} showToast={showToast} />
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
