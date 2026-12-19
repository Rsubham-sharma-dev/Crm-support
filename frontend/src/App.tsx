import { FormEvent, useEffect, useState } from 'react';
import { getStats, getCustomers, getAgents, getTickets, getTicket, createTicket, createCustomer, updateTicket, addComment, login } from './api';
import { Agent, Customer, Stats, Ticket, TicketDetail as TicketDetailType } from './types';
import TicketList from './components/TicketList';
import TicketDetail from './components/TicketDetail';
import { NewTicketForm, NewCustomerForm } from './components/Forms';

type User = { id: number; name: string; email: string; role: 'admin' | 'manager' | 'agent' };
type Page = 'Overview' | 'Inbox' | 'Customers' | 'Reports';
function NavIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    Overview: 'M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z',
    Inbox: 'M4 4h16v13h-5l-3 3-3-3H4z M8 9h8 M8 12h5',
    Customers: 'M16 20v-1.5a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4V20 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M17 4a4 4 0 0 1 0 7 M18 15h1a3 3 0 0 1 3 3v2',
    Reports: 'M4 19V5 M4 19h17 M8 15l3-4 3 2 5-7',
  };
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name] || paths.Overview} /></svg>;
}
export default function App() {
  const [page, setPage] = useState<Page>('Overview');
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('admin@support.com');
  const [password, setPassword] = useState('Admin123!');
  const [loginError, setLoginError] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selected, setSelected] = useState<TicketDetailType | null>(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadAll() {
    try {
      const isAgent = user?.role === 'agent';
      const [s, t, c, a] = await Promise.all([getStats(), getTickets(statusFilter, search), isAgent ? Promise.resolve([]) : getCustomers(), isAgent ? Promise.resolve([]) : getAgents()]);
      setStats(s); setTickets(t); setCustomers(c); setAgents(a); setError('');
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      if (/session|sign in/i.test(message)) signOut();
      setError(message || 'Could not load the workspace. Check the API and database connection.');
    } finally { setLoading(false); }
  }
  useEffect(() => {
    if (!localStorage.getItem('crm-token')) return;
    try { setUser(JSON.parse(localStorage.getItem('crm-user') || 'null')); } catch { signOut(); }
  }, []);
  useEffect(() => { if (user) { setLoading(true); void loadAll(); } }, [user, statusFilter, search]);
  function signOut() { localStorage.removeItem('crm-token'); localStorage.removeItem('crm-user'); setUser(null); setSelected(null); setPage('Overview'); }
  async function handleLogin(event: FormEvent) {
    event.preventDefault(); setLoginError('');
    try { setUser(await login(email, password)); } catch (err) { setLoginError(err instanceof Error ? err.message : 'Unable to sign in.'); }
  }
  async function handleSelectTicket(id: number) { try { setSelected(await getTicket(id)); } catch (err) { setError(err instanceof Error ? err.message : 'Could not load ticket.'); } }
  async function handleUpdateTicket(changes: { status?: string; agent_id?: number | null }) {
    if (!selected) return;
    try { await updateTicket(selected.id, changes); await handleSelectTicket(selected.id); await loadAll(); } catch (err) { setError(err instanceof Error ? err.message : 'Could not update ticket.'); }
  }
  async function handleAddComment(message: string) { if (!selected || !user) return; await addComment(selected.id, user.name, message); await handleSelectTicket(selected.id); }
  async function handleCreateTicket(body: { customer_id: number; title: string; description: string; priority: string }) {
    try { const ticket = await createTicket(body); await loadAll(); await handleSelectTicket(ticket.id); } catch (err) { setError(err instanceof Error ? err.message : 'Could not create ticket.'); }
  }
  async function handleCreateCustomer(body: { name: string; email: string; company?: string }) { try { await createCustomer(body); await loadAll(); } catch (err) { setError(err instanceof Error ? err.message : 'Could not add customer.'); } }

  if (!user) return <main className="login-screen"><section className="login-brand"><div className="brand-mark">O</div><span className="eyebrow">CUSTOMER SUPPORT</span><h1>Every conversation,<br />closer to resolved.</h1><p>A clear workspace for your team to help customers feel heard.</p></section><form className="login-card" onSubmit={handleLogin}><div className="brand-mark small">O</div><span className="eyebrow">WELCOME BACK</span><h2>Sign in to your workspace</h2><p className="muted">Pick up right where your team left off.</p>{loginError && <div className="error-banner">{loginError}</div>}<label>Email address<input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label><button className="primary login-button">Sign in</button><div className="demo-access"><strong>Demo accounts</strong><span>Admin: admin@support.com / Admin123!</span><span>Manager: manager@support.com / Manager123!</span><span>Agent: priya@support.com / Agent123!</span></div></form></main>;

  const cards = [ ['Open tickets', stats?.open, 'Needs a first response', 'blue'], ['In progress', stats?.in_progress, 'Being worked on', 'violet'], ['Resolved', stats?.resolved, 'Successfully closed out', 'green'], ['Urgent', stats?.urgent_open, 'Needs attention now', 'orange'] ];
  const isAdmin = user.role === 'admin';
  const canManage = user.role === 'admin' || user.role === 'manager';
  const navItems: Page[] = canManage ? ['Overview', 'Inbox', 'Customers', 'Reports'] : ['Overview', 'Inbox'];
  const changePage = (next: Page) => { setPage(next); setSelected(null); setSearch(''); setStatusFilter('all'); };
  const visibleTickets = page === 'Overview' ? tickets.slice(0, 5) : tickets;
  const ticketsPanel = <section className="work-area"><div className="ticket-column"><div className="section-heading"><div><span className="eyebrow">{page === 'Inbox' ? 'ALL CUSTOMER CONVERSATIONS' : 'RECENT ACTIVITY'}</span><h2>{page === 'Inbox' ? 'Tickets' : 'Recent tickets'} <span className="count-pill">{page === 'Overview' ? Math.min(5, tickets.length) : tickets.length}</span></h2></div>{page === 'Overview' && <button className="text-button" onClick={() => changePage('Inbox')}>View all tickets <span aria-hidden="true">→</span></button>}</div><div className="filters"><div className="search-wrap"><input aria-label="Search tickets" placeholder="Search by subject or customer..." value={search} onChange={e => setSearch(e.target.value)} /></div><select aria-label="Filter by status" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}><option value="all">All statuses</option><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="closed">Closed</option></select></div>{loading ? <p className="empty">Loading tickets…</p> : <TicketList tickets={visibleTickets} selectedId={selected?.id ?? null} onSelect={handleSelectTicket} />}</div><div className="detail-column">{selected ? <TicketDetail ticket={selected} agents={agents} canAssign={canManage} onUpdate={handleUpdateTicket} onAddComment={handleAddComment} /> : <div className="detail placeholder"><h3>Select a ticket</h3><p>Choose a conversation from the list to review it and reply to the customer.</p></div>}{page === 'Overview' && canManage && <div id="new-ticket" className="forms-grid"><NewTicketForm customers={customers} onCreate={handleCreateTicket} /><NewCustomerForm onCreate={handleCreateCustomer} /></div>}</div></section>;
  return <div className="app-shell"><aside className="sidebar"><div className="brand"><div className="brand-mark">O</div><span>orbit<span className="brand-light">desk</span></span></div><div className="workspace-label">{isAdmin ? 'ADMIN WORKSPACE' : 'WORKSPACE'}</div><nav>{navItems.map(item => <button key={item} className={`nav-item ${page === item ? 'active' : ''}`} onClick={() => changePage(item)}><span><NavIcon name={item} /></span>{item}{item === 'Inbox' && <i>{stats?.open ?? 0}</i>}</button>)}</nav><div className="sidebar-bottom"><div className="team-card"><div className="team-icon">{isAdmin ? 'A' : 'T'}</div><div><b>{isAdmin ? 'Admin controls' : 'Support team'}</b><small>{isAdmin ? 'Manage your workspace' : 'Team workspace'}</small></div></div><div className="user-row"><div className="avatar">{user.name.split(' ').map(s => s[0]).join('')}</div><div className="user-meta"><b>{user.name}</b><small>{user.role}</small></div><button className="logout" onClick={signOut}>Sign out</button></div></div></aside>
  <main className="main-content"><header className="topbar"><div className="breadcrumb">{isAdmin ? 'Administration' : 'Workspace'} <span>/</span> {page}</div><div className="top-actions"><span className="today">{user.email}</span><div className="avatar small-avatar">{user.name.split(' ').map(s => s[0]).join('')}</div></div></header><div className="content-wrap"><div className="page-heading"><div><span className="eyebrow">{isAdmin ? 'ADMINISTRATION' : 'CUSTOMER SUPPORT'}</span><h1>{page === 'Overview' ? `Good to see you, ${user.name.split(' ')[0]}` : page}</h1><p>{page === 'Overview' ? 'A clear view of your team’s customer support.' : page === 'Inbox' ? 'Work through open conversations and keep customers updated.' : page === 'Customers' ? 'View the people and companies your team supports.' : 'Track support volume and resolution progress.'}</p></div>{canManage && page !== 'Customers' && <button className="primary create-cta" onClick={() => { changePage('Overview'); setTimeout(() => document.getElementById('new-ticket')?.scrollIntoView(), 30); }}>Create ticket</button>}</div>{error && <div className="error-banner">{error}</div>}
  {page === 'Overview' && <section className="stats">{cards.map(([label,value,note,tone]) => <article className={`stat-card ${tone}`} key={label as string}><div className="stat-top"><span>{label}</span></div><strong>{value ?? '—'}</strong><small>{note}</small></article>)}<article className="customer-card"><div className="customer-copy"><span>CUSTOMER BASE</span><strong>{stats?.total_customers ?? '—'} <small>customers</small></strong><p>People your team is here to help.</p></div></article></section>}
  {page === 'Overview' || page === 'Inbox' ? ticketsPanel : page === 'Customers' ? <section className="customer-page"><div className="filters"><div className="search-wrap"><input placeholder="Search customers..." aria-label="Search customers" value={search} onChange={e => setSearch(e.target.value)} /></div><span className="count-pill">{customers.filter(c => `${c.name} ${c.email} ${c.company || ''}`.toLowerCase().includes(search.toLowerCase())).length} customers</span></div><div className="customer-table"><div className="customer-table-head"><span>CUSTOMER</span><span>COMPANY</span><span>EMAIL</span><span>ADDED</span></div>{customers.filter(c => `${c.name} ${c.email} ${c.company || ''}`.toLowerCase().includes(search.toLowerCase())).map(c => <div className="customer-table-row" key={c.id}><span><b>{c.name}</b><small>Customer #{c.id}</small></span><span>{c.company || '—'}</span><span>{c.email}</span><span>{new Date(c.created_at).toLocaleDateString()}</span></div>)}</div></section> : <section className="reports-grid"><article className="report-card"><span className="eyebrow">TICKET VOLUME</span><h2>{stats?.total_tickets ?? '—'} <small>total tickets</small></h2><div className="report-bars">{[['Open',stats?.open],['In progress',stats?.in_progress],['Resolved',stats?.resolved],['Closed',stats?.closed]].map(([label,value]) => <div className="report-bar-row" key={label as string}><span>{label}</span><div><i style={{width:`${stats?.total_tickets ? Math.max(4,Number(value) / stats.total_tickets * 100) : 0}%`}} /></div><b>{value ?? 0}</b></div>)}</div></article><article className="report-card"><span className="eyebrow">CUSTOMER HEALTH</span><h2>{stats?.total_customers ?? '—'} <small>customers supported</small></h2><p>Your customer directory is shared across the support team.</p></article></section>}
  <footer>{isAdmin ? 'Admin workspace' : 'Support workspace'}</footer></div></main></div>;
}
