import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { Customer } from "../types";
import { initials, avatarColor } from "../helpers";
import CustomerFormModal from "./CustomerFormModal";
import CustomerDetailsDrawer from "./CustomerDetailsDrawer";
import {
  PlusIcon,
  SearchIcon,
  XIcon,
  MoreIcon,
  EyeIcon,
  PencilIcon,
  TrashIcon,
  UsersIcon,
  AlertIcon,
  SortIcon,
} from "./icons";

type SortKey = "name" | "email" | "phone" | "company" | "created_at";
type SortDir = "asc" | "desc";
type FormState = { mode: "add" } | { mode: "edit"; customer: Customer };

interface Props {
  customers: Customer[];
  loading: boolean;
  error: string;
  canDelete: boolean;
  addSignal: number;
  onChanged: () => void | Promise<void>;
  onRetry: () => void | Promise<void>;
  showToast: (message: string) => void;
}

function sortValue(customer: Customer, key: SortKey): string {
  switch (key) {
    case "name":
      return customer.name.toLowerCase();
    case "email":
      return customer.email.toLowerCase();
    case "phone":
      return (customer.phone ?? "").toLowerCase();
    case "company":
      return (customer.company ?? "").toLowerCase();
    case "created_at":
      return customer.created_at;
  }
}

function sortCustomers(list: Customer[], key: SortKey, dir: SortDir): Customer[] {
  const copy = [...list];
  copy.sort((a, b) => {
    if (key === "created_at") {
      const diff = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      return dir === "asc" ? diff : -diff;
    }
    const av = sortValue(a, key);
    const bv = sortValue(b, key);
    // Empty values always go last, regardless of direction.
    if (!av && bv) return 1;
    if (av && !bv) return -1;
    if (!av && !bv) return 0;
    const diff = av.localeCompare(bv);
    return dir === "asc" ? diff : -diff;
  });
  return copy;
}

function ariaSort(active: boolean, dir: SortDir): "ascending" | "descending" | "none" {
  if (!active) return "none";
  return dir === "asc" ? "ascending" : "descending";
}

export default function CustomersPage({
  customers,
  loading,
  error,
  canDelete,
  addSignal,
  onChanged,
  onRetry,
  showToast,
}: Props) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("created_at");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const [formState, setFormState] = useState<FormState | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Customer | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [removedIds, setRemovedIds] = useState<number[]>([]);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const deletingRef = useRef(false);

  const [retrying, setRetrying] = useState(false);

  // The topbar "Add Customer" button increments this signal.
  // Ignore the value already present when this view mounts.
  const lastAddSignal = useRef(addSignal);
  useEffect(() => {
    if (addSignal !== lastAddSignal.current) {
      lastAddSignal.current = addSignal;
      setDetailId(null);
      setConfirmDelete(null);
      setOpenMenuId(null);
      setFormState({ mode: "add" });
    }
  }, [addSignal]);

  // Lock page scroll while a modal or drawer is open.
  const detailCustomer =
    detailId !== null ? customers.find((c) => c.id === detailId) ?? null : null;
  const overlayOpen = formState !== null || detailCustomer !== null || confirmDelete !== null;
  useEffect(() => {
    if (!overlayOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [overlayOpen]);

  // Close the details drawer if its customer disappears (e.g. after delete + reload).
  useEffect(() => {
    if (detailId !== null && !customers.some((c) => c.id === detailId)) {
      setDetailId(null);
    }
  }, [customers, detailId]);

  // Drop optimistic "removed" markers once the server list no longer contains them.
  useEffect(() => {
    setRemovedIds((prev) => {
      const next = prev.filter((id) => customers.some((c) => c.id === id));
      return next.length === prev.length ? prev : next;
    });
  }, [customers]);

  // Close the row actions menu on outside click or Escape.
  useEffect(() => {
    if (openMenuId === null) return;
    function onMouseDown(e: MouseEvent) {
      const target = e.target;
      if (!(target instanceof Element) || !target.closest("[data-actions-menu]")) {
        setOpenMenuId(null);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenuId(null);
    }
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenuId]);

  const activeCustomers = useMemo(
    () => customers.filter((c) => !removedIds.includes(c.id)),
    [customers, removedIds]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    const qIsPhoneLike = qDigits.length >= 3 && /^[\d\s()+-]+$/.test(q);

    const filtered = activeCustomers.filter((c) => {
      if (!q) return true;
      const fields = [c.name, c.email, c.company ?? "", c.phone ?? ""];
      if (fields.some((value) => value.toLowerCase().includes(q))) return true;
      if (qIsPhoneLike) {
        return (c.phone ?? "").replace(/\D/g, "").includes(qDigits);
      }
      return false;
    });

    return sortCustomers(filtered, sortKey, sortDir);
  }, [activeCustomers, search, sortKey, sortDir]);

  const total = activeCustomers.length;
  const shown = visible.length;
  const searchActive = search.trim().length > 0;
  const summary = `Showing ${shown} of ${total} ${total === 1 ? "customer" : "customers"}`;

  function toggleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  function requestDelete(customer: Customer) {
    setDeleteError("");
    setConfirmDelete(customer);
  }

  async function handleSaved(_customer: Customer, mode: "add" | "edit") {
    await onChanged();
    setFormState(null);
    showToast(mode === "edit" ? "Customer updated" : "Customer added");
  }

  async function handleConfirmDelete() {
    const target = confirmDelete;
    if (!target || deletingRef.current) return;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError("");
    try {
      await api.deleteCustomer(target.id);
      setRemovedIds((prev) => (prev.includes(target.id) ? prev : [...prev, target.id]));
      if (detailId === target.id) setDetailId(null);
      setConfirmDelete(null);
      showToast("Customer deleted");
      await onChanged();
    } catch (err: any) {
      setDeleteError(
        err?.message || "Could not delete this customer. Please try again."
      );
    } finally {
      deletingRef.current = false;
      setDeleting(false);
    }
  }

  async function handleRetry() {
    if (retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } catch {
      // App shows the error banner.
    } finally {
      setRetrying(false);
    }
  }

  let content: React.ReactNode;

  if (loading && customers.length === 0) {
    content = (
      <div className="card customers-card customers-skeleton" aria-busy="true" aria-label="Loading customers">
        <div className="customer-skeleton-head" />
        {[0, 1, 2, 3, 4].map((n) => (
          <div className="customer-skeleton-row" key={n}>
            <div className="sk-person">
              <span className="sk-block sk-avatar" />
              <span className="sk-block sk-line" style={{ width: n % 2 ? "72%" : "58%" }} />
            </div>
            <span className="sk-block sk-line" style={{ width: "82%" }} />
            <span className="sk-block sk-line" style={{ width: "62%" }} />
            <span className="sk-block sk-line" style={{ width: "70%" }} />
          </div>
        ))}
      </div>
    );
  } else if (error && activeCustomers.length === 0) {
    content = (
      <div className="card customers-empty customers-error" role="alert">
        <span className="empty-icon error">
          <AlertIcon size={18} />
        </span>
        <h3>Could not load customers</h3>
        <p>{error || "Something went wrong while loading customers. Please try again."}</p>
        <button type="button" className="btn primary" onClick={handleRetry} disabled={retrying}>
          {retrying ? "Retrying..." : "Try again"}
        </button>
      </div>
    );
  } else if (activeCustomers.length === 0) {
    content = (
      <div className="card customers-empty">
        <span className="empty-icon">
          <UsersIcon size={18} />
        </span>
        <h3>No customers yet</h3>
        <p>Add your first customer to start tracking relationships and support requests.</p>
        <button type="button" className="btn primary" onClick={() => setFormState({ mode: "add" })}>
          <PlusIcon size={15} /> Add Customer
        </button>
      </div>
    );
  } else {
    content = (
      <>
        <div className="customers-toolbar">
          <div className="customers-search">
            <SearchIcon size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customers..."
              aria-label="Search customers by name, email, phone or company"
              type="search"
            />
            {search && (
              <button
                type="button"
                className="clear-search"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                <XIcon size={14} />
              </button>
            )}
          </div>

          <div className="customers-toolbar-meta">
            <label className="customers-sort-mobile">
              <span className="sr-only">Sort customers</span>
              <select
                value={`${sortKey}:${sortDir}`}
                onChange={(e) => {
                  const [key, dir] = e.target.value.split(":") as [SortKey, SortDir];
                  setSortKey(key);
                  setSortDir(dir);
                }}
              >
                <option value="created_at:desc">Newest first</option>
                <option value="name:asc">Name A–Z</option>
                <option value="name:desc">Name Z–A</option>
                <option value="email:asc">Email A–Z</option>
                <option value="email:desc">Email Z–A</option>
                <option value="company:asc">Company A–Z</option>
              </select>
            </label>
            <span className="customers-count" aria-live="polite">
              {summary}
            </span>
          </div>
        </div>

        {shown === 0 ? (
          <div className="card customers-empty">
            <span className="empty-icon">
              <SearchIcon size={18} />
            </span>
            <h3>No customers match your search</h3>
            <p>
              No results for “{search.trim()}”. Try a different name, email, phone number or company.
            </p>
            <button type="button" className="btn" onClick={() => setSearch("")}>
              Clear search
            </button>
          </div>
        ) : (
          <div className="card customers-card">
            <table className="table customers-table">
              <colgroup>
                <col />
                <col style={{ width: "27%" }} />
                <col style={{ width: "17%" }} />
                <col style={{ width: "21%" }} />
                <col style={{ width: "56px" }} />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" aria-sort={ariaSort(sortKey === "name", sortDir)}>
                    <button type="button" className="th-sort" onClick={() => toggleSort("name")}>
                      Customer
                      <SortIcon active={sortKey === "name"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort(sortKey === "email", sortDir)}>
                    <button type="button" className="th-sort" onClick={() => toggleSort("email")}>
                      Email
                      <SortIcon active={sortKey === "email"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort(sortKey === "phone", sortDir)}>
                    <button type="button" className="th-sort" onClick={() => toggleSort("phone")}>
                      Phone
                      <SortIcon active={sortKey === "phone"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" aria-sort={ariaSort(sortKey === "company", sortDir)}>
                    <button type="button" className="th-sort" onClick={() => toggleSort("company")}>
                      Company
                      <SortIcon active={sortKey === "company"} direction={sortDir} />
                    </button>
                  </th>
                  <th scope="col" className="actions-th">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((customer) => (
                  <tr
                    key={customer.id}
                    className={
                      openMenuId === customer.id ? "customer-row menu-open" : "customer-row"
                    }
                    onClick={() => setDetailId(customer.id)}
                  >
                    <td className="customer-cell">
                      <div className="customer-identity">
                        <span
                          className="avatar customer-avatar"
                          style={{ background: avatarColor(customer.name) }}
                        >
                          {initials(customer.name)}
                        </span>
                        <button
                          type="button"
                          className="customer-name-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setOpenMenuId(null);
                            setDetailId(customer.id);
                          }}
                        >
                          {customer.name}
                        </button>
                      </div>
                    </td>
                    <td className="email-cell">
                      <span className="cell-label">Email</span>
                      <span className="cell-text" title={customer.email}>
                        {customer.email}
                      </span>
                    </td>
                    <td className="phone-cell">
                      <span className="cell-label">Phone</span>
                      {customer.phone ? (
                        <span className="cell-text">{customer.phone}</span>
                      ) : (
                        <span className="cell-empty">Not provided</span>
                      )}
                    </td>
                    <td className="company-cell">
                      <span className="cell-label">Company</span>
                      {customer.company ? (
                        <span className="cell-text" title={customer.company}>
                          {customer.company}
                        </span>
                      ) : (
                        <span className="cell-empty">Not provided</span>
                      )}
                    </td>
                    <td className="actions-cell" onClick={(e) => e.stopPropagation()}>
                      <div className="actions-wrap" data-actions-menu>
                        <button
                          type="button"
                          className="icon-btn actions-trigger"
                          aria-label={`Actions for ${customer.name}`}
                          aria-haspopup="menu"
                          aria-expanded={openMenuId === customer.id}
                          onClick={() =>
                            setOpenMenuId(openMenuId === customer.id ? null : customer.id)
                          }
                        >
                          <MoreIcon size={16} />
                        </button>
                        {openMenuId === customer.id && (
                          <div className="actions-menu" role="menu" aria-label={`Actions for ${customer.name}`}>
                            <button
                              type="button"
                              className="menu-item"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                setDetailId(customer.id);
                              }}
                            >
                              <EyeIcon size={15} /> View details
                            </button>
                            <button
                              type="button"
                              className="menu-item"
                              role="menuitem"
                              onClick={() => {
                                setOpenMenuId(null);
                                setFormState({ mode: "edit", customer });
                              }}
                            >
                              <PencilIcon size={15} /> Edit customer
                            </button>
                            {canDelete && (
                              <>
                                <div className="menu-sep" role="separator" />
                                <button
                                  type="button"
                                  className="menu-item danger"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    requestDelete(customer);
                                  }}
                                >
                                  <TrashIcon size={15} /> Delete customer
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="customers-page">
      {content}

      {detailCustomer && (
        <CustomerDetailsDrawer
          customer={detailCustomer}
          canDelete={canDelete}
          onClose={() => setDetailId(null)}
          onEdit={() => {
            setDetailId(null);
            setFormState({ mode: "edit", customer: detailCustomer });
          }}
          onDelete={() => {
            setDetailId(null);
            requestDelete(detailCustomer);
          }}
        />
      )}

      {formState && (
        <CustomerFormModal
          mode={formState.mode}
          customer={formState.mode === "edit" ? formState.customer : undefined}
          onClose={() => setFormState(null)}
          onSaved={handleSaved}
        />
      )}

      {confirmDelete && (
        <ConfirmDeleteModal
          customer={confirmDelete}
          deleting={deleting}
          error={deleteError}
          onCancel={() => {
            if (deletingRef.current) return;
            setConfirmDelete(null);
            setDeleteError("");
          }}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  );
}

interface ConfirmProps {
  customer: Customer;
  deleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function ConfirmDeleteModal({ customer, deleting, error, onCancel, onConfirm }: ConfirmProps) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !deleting) onCancel();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleting, onCancel]);

  return (
    <>
      <div
        className="overlay"
        onClick={() => {
          if (!deleting) onCancel();
        }}
      />
      <div
        className="modal customer-confirm-modal"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-customer-title"
        aria-describedby="delete-customer-desc"
      >
        <span className="confirm-icon">
          <TrashIcon size={17} />
        </span>
        <h2 id="delete-customer-title">Delete customer?</h2>
        <p id="delete-customer-desc">
          This will permanently delete <strong>{customer.name}</strong> ({customer.email}) and all of
          their tickets. This action cannot be undone.
        </p>

        {error && (
          <div className="error-banner form-error" role="alert">
            {error}
          </div>
        )}

        <div className="modal-foot">
          <button type="button" className="btn" onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className="btn danger" onClick={onConfirm} disabled={deleting}>
            {deleting && <span className="btn-spinner" aria-hidden="true" />}
            {deleting ? "Deleting..." : "Delete customer"}
          </button>
        </div>
      </div>
    </>
  );
}
