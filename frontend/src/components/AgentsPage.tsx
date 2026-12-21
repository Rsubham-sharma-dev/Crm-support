import { useState } from "react";
import { api } from "../api";
import { Agent, Ticket } from "../types";
import AgentCard from "./AgentCard";
import AgentStatsStrip from "./AgentStatsStrip";
import AddAgentModal from "./AddAgentModal";
import { initials, avatarColor } from "../helpers";

interface Props {
  agents: Agent[];
  tickets: Ticket[];
  onChanged: () => void;
  showToast: (message: string) => void;
}

export default function AgentsPage({ agents, tickets, onChanged, showToast }: Props) {
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState<"name" | "active" | "total">("name");
  const [sortDesc, setSortDesc] = useState(false);

  const filteredAgents = agents.filter((agent) => {
    if (!search.trim()) return true;
    const searchLower = search.trim().toLowerCase();
    return (
      agent.name.toLowerCase().includes(searchLower) ||
      agent.email.toLowerCase().includes(searchLower)
    );
  });

  const sortedAgents = [...filteredAgents].sort((a, b) => {
    let aVal: number | string, bVal: number | string;

    if (sortBy === "name") {
      aVal = a.name;
      bVal = b.name;
    } else {
      const aTickets = tickets.filter((t) => t.agent_id === a.id).length;
      const bTickets = tickets.filter((t) => t.agent_id === b.id).length;
      aVal = aTickets;
      bVal = bTickets;
    }

    const comparison = aVal > bVal ? 1 : aVal < bVal ? -1 : 0;
    return sortDesc ? -comparison : comparison;
  });

  const [showAddAgent, setShowAddAgent] = useState(false);

  function handleAddAgent() {
    setShowAddAgent(true);
  }

  async function handleAgentAdded() {
    onChanged();
    setShowAddAgent(false);
  }

  const agentElements: React.ReactNode[] = [];
  for (let i = 0; i < sortedAgents.length; i++) {
    const agent = sortedAgents[i];
    agentElements.push(
      <AgentCard
        key={agent.id}
        agent={agent}
        tickets={tickets}
        onViewDetails={() => showToast("View details clicked")}
        canManage={true}
      />
    );
  }

  return (
    <div className="team-page">
      <div className="team-heading">
        <h2>Agents</h2>
        <button className="btn primary" onClick={handleAddAgent}>Add Agent</button>
      </div>
      <AddAgentModal
          open={showAddAgent}
          setOpen={setShowAddAgent}
          agents={agents}
          onChanged={handleAgentAdded}
          showToast={showToast}
      />

      <AgentStatsStrip
        stats={{ total: agents.length, open: 0, in_progress: 0, resolved: 0, closed: 0, urgent_open: 0 }}
        agents={agents}
        tickets={tickets}
      />

      <div className="toolbar">
        <div className="toolbar-left">
          <svg
            className="search-icon"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m21 21-4.3-4.3" />
          </svg>
          <input
            className="search-box"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search agents or emails..."
            autoComplete="off"
            style={{ width: "300px" }}
            aria-label="Search agents"
          />
        </div>
        <div className="toolbar-right">
          <select
            className="ghost-select"
            onChange={(e) => {
              const value = e.target.value as "name" | "active" | "total";
              setSortBy(value);
            }}
            style={{ minWidth: "140px" }}
          >
            <option value="name">Sort by name</option>
            <option value="active">Sort by active tickets</option>
            <option value="total">Sort by total tickets</option>
          </select>
          <select
            className="ghost-select"
            value={sortDesc ? "desc" : "asc"}
            onChange={(e) => setSortDesc(e.target.value === "desc")}
            style={{ minWidth: "100px", marginLeft: "8px" }}
          >
            <option value="asc">Ascending</option>
            <option value="desc">Descending</option>
          </select>
        </div>
      </div>

      <section className="agent-grid">
        {sortedAgents.length === 0 && search.trim() && (
          <div className="card empty">
            <strong>No agents found</strong>
            <p>Try a different search term or add a new agent.</p>
          </div>
        )}

        {sortedAgents.length === 0 && !search.trim() && (
          <div className="card empty">
            <strong>No agents available</strong>
            <p>Add your first agent to get started.</p>
          </div>
        )}

        {sortedAgents.length > 0 ? (
          agentElements
        ) : null}
      </section>
    </div>
  );
}
