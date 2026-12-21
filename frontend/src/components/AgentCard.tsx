import { Ticket, TicketStatus, Agent } from "../types";
import { User } from "../types";
import { initials, avatarColor } from "../helpers";

interface AgentCardProps {
  agent: Agent;
  tickets: Ticket[];
  onViewDetails: (agentId: number) => void;
  onDeactivate?: (agentId: number) => void;
  onReactivate?: (agentId: number) => void;
  onRemove?: (agentId: number) => void;
  canManage: boolean;
}

const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};

function workloadBadge(active: number, total: number): string {
  if (total === 0) return "No tickets";
  if (active === 0) return "No active";
  if (active === total) return "Fully loaded";
  return `${active}/${total}`;
}

function statusColor(status: TicketStatus): string {
  switch (status) {
    case "open":
      return "#f97316";
    case "in_progress":
      return "#10b981";
    case "resolved":
      return "#6b7280";
    case "closed":
      return "#8b5cf7";
    default:
      return "#6b7280";
  }
}

export default function AgentCard({
  agent,
  tickets,
  onViewDetails,
  onDeactivate,
  onReactivate,
  onRemove,
  canManage,
}: AgentCardProps) {
  const agentTickets = tickets.filter((t) => t.agent_id === agent.id);
  const activeTickets = agentTickets.filter(
    (t) => t.status === "open" || t.status === "in_progress"
  );
  const totalTickets = agentTickets.length;

  const handleViewDetails = () => onViewDetails(agent.id);
  const handleDeactivate = () => onDeactivate?.(agent.id);
  const handleReactivate = () => onReactivate?.(agent.id);
  const handleRemove = () => onRemove?.(agent.id);

  return (
    <div className="card agent-card">
      <div className="agent-header">
        <span className="avatar lg" style={{ background: avatarColor(agent.name) }}>
          {initials(agent.name)}
        </span>
        <div className="agent-identity">
          <strong>{agent.name}</strong>
          {agent.email && (
            <span className="muted agent-email">{agent.email}</span>
          )}
        </div>
      </div>

      <div className="agent-workload">
        <div>
          <strong>{totalTickets}</strong>
          <span>Total</span>
        </div>
        <div>
          <strong>{activeTickets.length}</strong>
          <span>Active</span>
        </div>
        <span className="muted pill">{workloadBadge(activeTickets.length, totalTickets)}</span>
      </div>

      {canManage && (
        <div className="agent-actions">
          <button
            className="icon-btn"
            onClick={handleViewDetails}
            title="View details"
            aria-label="View details"
          >
            ⋯
          </button>
        </div>
      )}
    </div>
  );
}
