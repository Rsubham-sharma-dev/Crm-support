import { Stats } from "../types";
import { Ticket, Agent } from "../types";

interface AgentStatsStripProps {
  stats: Stats | null;
  agents: Agent[];
  tickets: Ticket[];
}

export default function AgentStatsStrip({
  stats,
  agents,
  tickets,
}: AgentStatsStripProps) {
  const totalAgents = agents.length;

  const agentsWithTickets = agents.filter(
    (agent) => tickets.filter((t) => t.agent_id === agent.id).length > 0
  ).length;

  const totalAssignedTickets = tickets.filter(
    (t) => t.agent_id != null
  ).length;

  const unassignedTickets = tickets.filter(
    (t) => t.agent_id == null
  ).length;

  return (
    <section className="summary-strip">
      <div className="summary-item">
        <span className="dot" style={{ background: "#9ca3af" }} />
        <strong>{totalAgents}</strong>
        <span>Total Agents</span>
      </div>
      <div className="summary-item">
        <span className="dot" style={{ background: "#10b981" }} />
        <strong>{agentsWithTickets}</strong>
        <span>Active Agents</span>
      </div>
      <div className="summary-item">
        <span className="dot" style={{ background: "#f97316" }} />
        <strong>{totalAssignedTickets}</strong>
        <span>Assigned Tickets</span>
      </div>
      <div className="summary-item">
        <span className="dot" style={{ background: "#6b7280" }} />
        <strong>{unassignedTickets}</strong>
        <span>Unassigned</span>
      </div>
    </section>
  );
}