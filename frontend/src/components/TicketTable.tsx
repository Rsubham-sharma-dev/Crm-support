import { Ticket } from "../types";
import { initials, avatarColor, relativeTime, statusLabel } from "../helpers";

// Priority as small signal bars (like Linear), not a colourful pill.
// Only "urgent" gets red text, so real urgency stands out.
const PRIORITY_BARS: Record<string, number> = { low: 1, medium: 2, high: 3, urgent: 4 };
function PriorityMark({ priority }: { priority: string }) {
  const filled = PRIORITY_BARS[priority] ?? 2;
  return (
    <span className={priority === "urgent" ? "priority urgent" : "priority"}>
      <span className="priority-bars" aria-hidden="true">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={n <= filled ? "bar filled" : "bar"} style={{ height: 3 + n * 2 }} />
        ))}
      </span>
      {priority}
    </span>
  );
}

interface Props {
  tickets: Ticket[];
  loading: boolean;
  selectedId: number | null;
  onSelect: (ticket: Ticket) => void;
}

// The ticket list as a clean table. Clicking a row opens the detail drawer.
export default function TicketTable({ tickets, loading, selectedId, onSelect }: Props) {
  if (loading) {
    return (
      <div className="card">
        {[1, 2, 3, 4, 5].map((n) => (
          <div key={n} className="skeleton-row" />
        ))}
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="card empty">
        <strong>No tickets found</strong>
        <p>Try a different search or filter, or create a new ticket.</p>
      </div>
    );
  }

  return (
    <div className="card table-card">
      <table className="table">
        <thead>
          <tr>
            <th>Ticket</th>
            <th>Customer</th>
            <th>Assignee</th>
            <th>Priority</th>
            <th>Status</th>
            <th>Age</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map((ticket) => (
            <tr
              key={ticket.id}
              className={ticket.id === selectedId ? "row selected" : "row"}
              onClick={() => onSelect(ticket)}
            >
              <td>
                <div className="ticket-title">
                  <span className="ticket-id">#{ticket.id}</span>
                  <strong>{ticket.title}</strong>
                </div>
                {ticket.description && (
                  <div className="ticket-desc">{ticket.description}</div>
                )}
              </td>
              <td>
                <span className="person">
                  <span className="avatar sm" style={{ background: avatarColor(ticket.customer_name) }}>
                    {initials(ticket.customer_name)}
                  </span>
                  {ticket.customer_name}
                </span>
              </td>
              <td>
                {ticket.agent_name ? (
                  <span className="person">
                    <span className="avatar sm" style={{ background: avatarColor(ticket.agent_name) }}>
                      {initials(ticket.agent_name)}
                    </span>
                    {ticket.agent_name}
                  </span>
                ) : (
                  <span className="muted">Unassigned</span>
                )}
              </td>
              <td>
                <PriorityMark priority={ticket.priority} />
              </td>
              <td>
                <span className="status-cell">
                  <span className={`dot status-dot-${ticket.status}`} />
                  {statusLabel(ticket.status)}
                </span>
              </td>
              <td className="muted nowrap">{relativeTime(ticket.created_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
