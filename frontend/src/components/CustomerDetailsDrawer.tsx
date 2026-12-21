import { useEffect } from "react";
import { Customer } from "../types";
import { initials, avatarColor, formatDate } from "../helpers";
import {
  XIcon,
  PencilIcon,
  TrashIcon,
  MailIcon,
  PhoneIcon,
  BuildingIcon,
  CalendarIcon,
} from "./icons";

interface Props {
  customer: Customer;
  canDelete: boolean;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

// Right-side details panel for one customer.
export default function CustomerDetailsDrawer({
  customer,
  canDelete,
  onClose,
  onEdit,
  onDelete,
}: Props) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <>
      <div className="overlay" onClick={onClose} />
      <aside
        className="drawer customer-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-drawer-title"
      >
        <div className="drawer-head">
          <span className="ticket-id">Customer #{customer.id}</span>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <XIcon size={16} />
          </button>
        </div>

        <div className="customer-profile">
          <span className="avatar lg" style={{ background: avatarColor(customer.name) }}>
            {initials(customer.name)}
          </span>
          <div>
            <h2 id="customer-drawer-title">{customer.name}</h2>
            {customer.company ? (
              <span className="customer-profile-company">{customer.company}</span>
            ) : (
              <span className="muted">No company</span>
            )}
          </div>
        </div>

        <div className="customer-drawer-actions">
          <button type="button" className="btn" onClick={onEdit}>
            <PencilIcon size={14} />
            Edit customer
          </button>
          {canDelete && (
            <button type="button" className="btn danger-ghost" onClick={onDelete}>
              <TrashIcon size={14} />
              Delete
            </button>
          )}
        </div>

        <div className="drawer-meta customer-meta">
          <div>
            <span className="meta-label">
              <MailIcon size={14} /> Email
            </span>
            <strong>
              <a href={`mailto:${customer.email}`}>{customer.email}</a>
            </strong>
          </div>
          <div>
            <span className="meta-label">
              <PhoneIcon size={14} /> Phone
            </span>
            {customer.phone ? (
              <strong>
                <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`}>{customer.phone}</a>
              </strong>
            ) : (
              <span className="meta-empty">Not provided</span>
            )}
          </div>
          <div>
            <span className="meta-label">
              <BuildingIcon size={14} /> Company
            </span>
            {customer.company ? (
              <strong>{customer.company}</strong>
            ) : (
              <span className="meta-empty">Not provided</span>
            )}
          </div>
          <div>
            <span className="meta-label">
              <CalendarIcon size={14} /> Added
            </span>
            <strong>{formatDate(customer.created_at)}</strong>
          </div>
        </div>
      </aside>
    </>
  );
}
