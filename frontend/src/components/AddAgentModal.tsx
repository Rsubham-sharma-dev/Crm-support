import { useState } from "react";
import { api } from "../api";
import { Agent } from "../types";

interface AddAgentModalProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  agents: Agent[];
  onChanged: () => void;
  showToast: (message: string) => void;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function AddAgentModal({
  open,
  setOpen,
  agents,
  onChanged,
  showToast,
}: AddAgentModalProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [duplicate, setDuplicate] = useState(false);

  const existingEmails = agents.map((a) => a.email).filter((e) => e.trim() !== "");

  async function handleSubmit() {
    setError("");
    setDuplicate(false);

    if (!name.trim()) {
      setError("Full name is required");
      return;
    }

    if (!email.trim()) {
      setError("Work email is required");
      return;
    }

    if (!isValidEmail(email)) {
      setError("Please enter a valid work email");
      return;
    }

    if (existingEmails.includes(email.trim())) {
      setDuplicate(true);
      return;
    }

    setSaving(true);
    try {
      await api.createAgent({ name: name.trim(), email: email.trim() });
      showToast("Agent added successfully");
      setOpen(false);
      onChanged();
    } catch (err: any) {
      showToast(err.message || "Could not add agent");
    } finally {
      setSaving(false);
    }
  }

  if (!open) return null;

  return (
    <div className="team-modal-overlay" onClick={() => setOpen(false)}>
      <div className="team-modal" role="dialog" aria-modal="true" aria-labelledby="add-agent-title" onClick={e => e.stopPropagation()}>
        <div className="drawer-head">
          <h2 id="add-agent-title">Add Agent</h2>
          <button type="button" className="icon-btn team-modal-close" onClick={() => setOpen(false)} aria-label="Close">
            ✕
          </button>
        </div>

        {duplicate && (
          <div className="error-banner" style={{ margin: "12px 0" }}>
            An agent with this email already exists.
          </div>
        )}

        {error && (
          <div className="error-banner">{error}</div>
        )}

        <form
          onSubmit={e => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <div className="team-agent-fields">
            <label>
              Full Name *
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Priya Nair"
                required
                autoComplete="name"
              />
            </label>

            <label>
              Work Email *
              <input
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. priya@company.com"
                type="email"
                required
                autoComplete="email"
              />
            </label>
          </div>

          <div className="modal-foot team-agent-modal-foot">
            <button
              type="button"
              className="btn"
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn primary"
              disabled={saving || duplicate}
            >
              {saving ? "Creating..." : duplicate ? "Email exists" : "Add Agent"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
