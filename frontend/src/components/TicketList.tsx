import { Ticket } from '../types';

// Props = the inputs a component receives from its parent.
// We describe them with an interface, like any other object shape.
interface Props {
  tickets: Ticket[];
  selectedId: number | null;
  onSelect: (id: number) => void; // a function that takes an id
}

// "in_progress" -> "In Progress" for display
export function prettyLabel(value: string) {
  return value
    .split('_')
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

export default function TicketList({ tickets, selectedId, onSelect }: Props) {
  if (tickets.length === 0) {
    return <p className="empty">No tickets found.</p>;
  }

  return (
    <div className="ticket-list">
      {tickets.map((ticket) => (
        <button
          key={ticket.id}
          className={ticket.id === selectedId ? 'ticket-card selected' : 'ticket-card'}
          onClick={() => onSelect(ticket.id)}
        >
          <div className="ticket-card-top">
            <span className="ticket-id">#{ticket.id}</span>
            <span className={`badge priority-${ticket.priority}`}>
              {prettyLabel(ticket.priority)}
            </span>
            <span className={`badge status-${ticket.status}`}>
              {prettyLabel(ticket.status)}
            </span>
          </div>
          <div className="ticket-title">{ticket.title}</div>
          <div className="ticket-meta">
            {ticket.customer_name}
            {ticket.agent_name ? ` · ${ticket.agent_name}` : ' · Unassigned'}
          </div>
        </button>
      ))}
    </div>
  );
}
