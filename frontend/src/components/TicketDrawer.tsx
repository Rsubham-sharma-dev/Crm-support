import { useEffect, useState } from "react";
import { api } from "../api";
import { Ticket, Agent, Comment } from "../types";
import { initials, avatarColor, formatDate } from "../helpers";

interface Props {
  ticket: Ticket;
  agents: Agent[];
  canDelete: boolean; // admins only; backend enforces it too
  onClose: () => void;
  onChanged: () => void; // tell App to reload list + stats
  showToast: (message: string) => void;
}

// Right-side panel for one ticket: details, status/priority/assignee
// controls, the comment thread, and delete.
export default function TicketDrawer({ ticket, agents, canDelete, onClose, onChanged, showToast }: Props) {
  const [comments, setComments] = useState<Comment[]>([]);
  const [reply, setReply] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.getComments(ticket.id).then(setComments).catch(() => setComments([]));
  }, [ticket.id]);

  // One helper for every small update (status, priority, assignee)
  async function update(changes: Record<string, unknown>, message: string) {
    try {
      setSaving(true);
      await api.updateTicket(ticket.id, changes);
      showToast(message);
      onChanged();
    } catch (err: any) {
      showToast(err.message || "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function sendReply() {
    if (!reply.trim()) return;
    try {
      // No author sent: the backend takes it from the logged-in user.
      const comment = await api.addComment(ticket.id, { body: reply.trim() });
      setComments([...comments, comment]);
      setReply("");
    } catch (err: any) {
      showToast(err.message || "Could not add reply");
    }
  }

  async function remove() {
    if (!confirm(`Delete ticket #${ticket.id}? This cannot be undone.`)) return;
    try {
      await api.deleteTicket(ticket.id);
      showToast("Ticket deleted");
      onClose();
      onChanged();
    } catch (err: any) {
      showToast(err.message || "Delete failed");
    }
  }

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside className="drawer">
        <div className="drawer-head">
          <span className="ticket-id">Ticket #{ticket.id}</span>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <h2>{ticket.title}</h2>
        <p className="drawer-desc">{ticket.description || "No description provided."}</p>

        <div className="drawer-meta">
          <div>
            <span>Customer</span>
            <strong>{ticket.customer_name}</strong>
          </div>
          <div>
            <span>Created</span>
            <strong>{formatDate(ticket.created_at)}</strong>
          </div>
        </div>

        <div className="field-grid">
          <label>
            Status
            <select
              value={ticket.status}
              disabled={saving}
              onChange={(e) => update({ status: e.target.value }, "Status updated")}
            >
              <option value="open">Open</option>
              <option value="in_progress">In progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </label>

          <label>
            Priority
            <select
              value={ticket.priority}
              disabled={saving}
              onChange={(e) => update({ priority: e.target.value }, "Priority updated")}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </label>

          <label>
            Assignee
            <select
              value={ticket.agent_id ?? ""}
              disabled={saving}
              onChange={(e) =>
                update(
                  { agent_id: e.target.value ? Number(e.target.value) : null },
                  "Assignee updated"
                )
              }
            >
              <option value="">Unassigned</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <h3 className="section-title">Conversation</h3>
        <div className="comments">
          {comments.length === 0 && <p className="muted">No replies yet.</p>}
          {comments.map((comment) => (
            <div key={comment.id} className="comment">
              <span className="avatar sm" style={{ background: avatarColor(comment.author) }}>
                {initials(comment.author)}
              </span>
              <div>
                <div className="comment-head">
                  <strong>{comment.author}</strong>
                  <span>{formatDate(comment.created_at)}</span>
                </div>
                <p>{comment.body}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="reply-box">
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="Write a reply..."
            rows={3}
          />
          <button className="btn primary" onClick={sendReply} disabled={!reply.trim()}>
            Send reply
          </button>
        </div>

        {canDelete && (
          <button className="btn danger-ghost" onClick={remove}>
            Delete ticket
          </button>
        )}
      </aside>
    </>
  );
}
