import { useState } from "react";
import { api } from "../api";
import { User } from "../types";

interface Props {
  onLoggedIn: (user: User) => void;
}



export default function LoginPage({ onLoggedIn }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const data = await api.login(email.trim(), password);
      onLoggedIn(data.user);
    } catch (err: any) {
      setError(err.message || "Login failed. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <div className="login-left">
      <div className="login-card">
        <div className="brand login-brand">
          <div className="brand-mark">S</div>
          <div>
            <strong>SupportDesk</strong>
            <span>Internal CRM</span>
          </div>
        </div>

        <h1>Welcome back</h1>
        <p className="muted login-sub">Log in to your support workspace.</p>

        {error && <div className="error-banner">{error}</div>}

        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            autoFocus
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Your password"
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </label>

        <button className="btn primary login-btn" onClick={submit} disabled={loading}>
          {loading ? "Logging in..." : "Log in"}
        </button>


      </div>
      </div>

      {/* Right panel: a quiet preview of the workspace, like Attio/Linear
          login pages. Static rows, no fake charts or gradients. */}
      <div className="login-right">
        <div className="login-preview">
          <div className="preview-head">
            <strong>Inbox</strong>
            <span>6 open</span>
          </div>
          {[
            ["Login page shows blank screen", "Rahul Mehta", "Urgent", "#dc2626"],
            ["Invoice PDF not downloading", "Ananya Iyer", "In progress", "#2563eb"],
            ["Password reset email delayed", "Karthik Rao", "Open", "#d97706"],
            ["Export to Excel broken", "Karthik Rao", "Resolved", "#059669"],
          ].map(([title, customer, status, color]) => (
            <div key={title} className="preview-row">
              <span className="dot" style={{ background: color }} />
              <span className="preview-title">{title}</span>
              <span className="preview-meta">{customer}</span>
              <span className="preview-meta">{status}</span>
            </div>
          ))}
          <p className="preview-note">
            Tickets, customers and assignments in one place — built for
            support teams who live in their inbox.
          </p>
        </div>
      </div>
    </div>
  );
}
