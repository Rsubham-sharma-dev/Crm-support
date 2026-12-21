import { useState } from "react";
import { api } from "../api";
import { Customer, Agent } from "../types";

interface Props {
  customers: Customer[];
  agents: Agent[];
  onClose: () => void;
  onCreated: () => void;
  showToast: (message: string) => void;
}

// "New ticket" modal form. Each input is controlled by React state.
export default function TicketForm({ customers, agents, onClose, onCreated, showToast }: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [customerId, setCustomerId] = useState("");
  const [agentId, setAgentId] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit() {
    if (!title.trim() || !customerId) {
      setError("Title and customer are required.");
      return;
    }
    try {
      setSaving(true);
      await api.createTicket({
        title: title.trim(),
        description: description.trim() || null,
        priority,
        customer_id: Number(customerId),
        agent_id: agentId ? Number(agentId) : null,
      });
      showToast("Ticket created");
      onCreated();
      onClose();
    } catch (err: any) {
      setError(err.message || "Could not create ticket");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal">
        <div className="modal-head">
          <h2>New ticket</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <label>
          Title *
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Login page shows blank screen"
            autoFocus
          />
        </label>

        <label>
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What happened? Steps to reproduce..."
            rows={4}
          />
        </label>

        <div className="field-grid">
          <label>
            Customer *
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Select customer</option>
              {customers.map((customer) => (
                <option key={customer.id} value={customer.id}>
                  {customer.name}
                  {customer.company ? ` · ${customer.company}` : ""}
                </option>
              ))}
            </select>
          </label>

          <label>
            Assignee
            <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
              <option value="">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Priority
            <select value={priority} onChange={(e) => setPriority(e.target.value)}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>
        </div>

        <div className="modal-foot">
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" onClick={submit} disabled={saving}>
            {saving ? "Creating..." : "Create ticket"}
          </button>
        </div>
      </div>
    </>
  );
}
