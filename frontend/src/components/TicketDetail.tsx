import { useState } from 'react';
import { Agent, TicketDetail as TicketDetailType } from '../types';
import { prettyLabel } from './TicketList';

interface Props {
  ticket: TicketDetailType;
  agents: Agent[];
  canAssign: boolean;
  onUpdate: (changes: { status?: string; agent_id?: number | null }) => void;
  onAddComment: (message: string) => void;
}

export default function TicketDetail({ ticket, agents, canAssign, onUpdate, onAddComment }: Props) {
  const [message, setMessage] = useState('');

  function handleSubmitComment() {
    if (!message.trim()) return;
    onAddComment(message);
    setMessage('');
  }

  return (
    <div className="detail">
      <div className="detail-header">
        <h2>
          #{ticket.id} {ticket.title}
        </h2>
        <span className={`badge priority-${ticket.priority}`}>
          {prettyLabel(ticket.priority)}
        </span>
      </div>

      <p className="detail-customer">
        {ticket.customer_name} ({ticket.customer_email})
      </p>
      <p className="detail-description">{ticket.description}</p>

      <div className="detail-controls">
        <label>
          Status
          <select
            value={ticket.status}
            onChange={(e) => onUpdate({ status: e.target.value })}
          >
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </select>
        </label>

        {canAssign && <label>
          Assigned to
          <select
            value={ticket.agent_id ?? ''}
            onChange={(e) =>
              onUpdate({ agent_id: e.target.value === '' ? null : Number(e.target.value) })
            }
          >
            <option value="">Unassigned</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
              </option>
            ))}
          </select>
        </label>}
      </div>

      <h3>Conversation</h3>
      {ticket.comments.length === 0 && <p className="empty">No comments yet.</p>}
      {ticket.comments.map((comment) => (
        <div key={comment.id} className="comment">
          <div className="comment-author">
            {comment.author_name}
            <span className="comment-date">
              {new Date(comment.created_at).toLocaleString()}
            </span>
          </div>
          <p>{comment.message}</p>
        </div>
      ))}

      <div className="comment-form">
        <textarea
          placeholder="Write a reply..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={3}
        />
        <button className="primary" onClick={handleSubmitComment}>
          Add comment
        </button>
      </div>
    </div>
  );
}
