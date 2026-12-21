import { User } from "../types";
import { initials, avatarColor } from "../helpers";

export type View = "tickets" | "customers" | "agents" | "analytics";

interface Props {
  view: View;
  onChange: (view: View) => void;
  openCount: number;
  user: User;
  onLogout: () => void;
  onShowSessions: () => void;
}

const ROLE_LABEL: Record<User["role"], string> = {
  superadmin: "Super Admin",
  admin: "Admin",
  sales_agent: "Sales Agent",
};

// Small inline SVG icons (stroke style, like Lucide used by Linear/Attio).
// No icon library needed for three icons.
function Icon({ path }: { path: string }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  );
}

const ICONS = {
  inbox: "M22 12h-6l-2 3h-4l-2-3H2 M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",
  customers: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  agents: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z M9 12l2 2 4-4",
};

// Left navigation. The parent (App) owns the `view` state,
// this component only displays it and reports clicks.
export default function Sidebar({ view, onChange, openCount, user, onLogout, onShowSessions }: Props) {
  const items: { view: View; label: string; icon: string; count?: number }[] = [
    { view: "tickets", label: "Inbox", icon: ICONS.inbox, count: openCount },
    { view: "customers", label: "Customers", icon: ICONS.customers },
    { view: "agents", label: "Team", icon: ICONS.agents },
  ];

  if (user.role === "superadmin" || user.role === "admin") {
    items.push({
      view: "analytics",
      label: "Analytics",
      icon: "M12 2L2 7l10 5 7-4-2-3-5 4z",
    });
  }

  return (
    <aside className="sidebar">
      <button className="workspace" type="button">
        <span className="brand-mark">S</span>
        <span className="workspace-name">
          <strong>SupportDesk</strong>
          <span>Internal CRM</span>
        </span>
        <span className="workspace-chevron">⌄</span>
      </button>

      <div className="nav-label">Workspace</div>
      <nav className="nav">
        {items.map((item) => (
          <button
            key={item.view}
            className={view === item.view ? "nav-item active" : "nav-item"}
            onClick={() => onChange(item.view)}
          >
            <Icon path={item.icon} />
            {item.label}
            {item.count !== undefined && item.count > 0 && (
              <span className="nav-count">{item.count}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="sidebar-foot">
        <div className="sidebar-user">
          <span className="avatar" style={{ background: avatarColor(user.name) }}>
            {initials(user.name)}
          </span>
          <span className="sidebar-user-text">
            <strong>{user.name}</strong>
            <span>{ROLE_LABEL[user.role]}</span>
          </span>
        </div>
        <div className="sidebar-actions">
          <button className="sidebar-link" onClick={onShowSessions}>Sessions</button>
          <button className="sidebar-link" onClick={onLogout}>Log out</button>
        </div>
      </div>
    </aside>
  );
}
