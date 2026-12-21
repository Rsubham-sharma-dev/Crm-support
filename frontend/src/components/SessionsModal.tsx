import { useEffect, useState } from "react";
import { api } from "../api";
import { SessionInfo } from "../types";
import { formatDate } from "../helpers";

interface Props {
  onClose: () => void;
  showToast: (message: string) => void;
}

// "My sessions": every active login for this account.
// Revoking one logs that device out immediately, because the backend
// checks the sessions table on every request.
export default function SessionsModal({ onClose, showToast }: Props) {
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      setSessions(await api.getSessions());
    } catch (err: any) {
      showToast(err.message || "Could not load sessions");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function revoke(session: SessionInfo) {
    try {
      await api.revokeSession(session.id);
      showToast(session.current ? "This session revoked — you will be logged out" : "Session revoked");
      load();
    } catch (err: any) {
      showToast(err.message || "Could not revoke session");
    }
  }

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <div className="modal">
        <div className="modal-head">
          <h2>My sessions</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        <p className="muted" style={{ margin: 0 }}>
          Devices currently logged in to your account. Revoking a session
          logs that device out immediately.
        </p>

        {loading ? (
          <p className="muted">Loading sessions...</p>
        ) : (
          <div className="session-list">
            {sessions.map((session) => (
              <div key={session.id} className="session-row">
                <div>
                  <strong>
                    {session.current ? "This device" : "Other device"}
                    {session.current && <span className="pill status-resolved"> current</span>}
                  </strong>
                  <span className="muted session-agent">
                    {session.user_agent || "Unknown browser"}
                  </span>
                  <span className="muted">
                    Logged in {formatDate(session.created_at)} · expires{" "}
                    {formatDate(session.expires_at)}
                  </span>
                </div>
                <button className="btn small danger-ghost" onClick={() => revoke(session)}>
                  Revoke
                </button>
              </div>
            ))}
            {sessions.length === 0 && <p className="muted">No active sessions.</p>}
          </div>
        )}
      </div>
    </>
  );
}
