import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { Customer } from "../types";
import { XIcon } from "./icons";

type Mode = "add" | "edit";
type Field = "name" | "email" | "phone" | "company";
type FormValues = Record<Field, string>;
type FormErrors = Partial<Record<Field, string>>;

interface Props {
  mode: Mode;
  customer?: Customer;
  onClose: () => void;
  onSaved: (customer: Customer, mode: Mode) => void | Promise<void>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Optional phone: allow international formats. Only digits, spaces, +, -, ( ) and .
function validatePhone(value: string): string {
  if (!value) return "";
  if (!/^\+?[\d\s().-]+$/.test(value)) {
    return "Use digits, spaces, +, -, ( ) or . only.";
  }
  const digits = value.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 15) {
    return "Enter a phone number with 6 to 15 digits.";
  }
  return "";
}

function validateField(field: Field, value: string): string {
  const trimmed = value.trim();
  switch (field) {
    case "name":
      if (!trimmed) return "Full name is required.";
      if (trimmed.length > 120) return "Full name must be 120 characters or fewer.";
      return "";
    case "email":
      if (!trimmed) return "Email address is required.";
      if (trimmed.length > 254) return "Email address is too long.";
      if (!EMAIL_RE.test(trimmed)) return "Enter a valid email address, e.g. name@company.com.";
      return "";
    case "phone":
      return validatePhone(trimmed);
    case "company":
      if (trimmed.length > 120) return "Company must be 120 characters or fewer.";
      return "";
  }
}

function validateAll(values: FormValues): FormErrors {
  const errors: FormErrors = {};
  (Object.keys(values) as Field[]).forEach((field) => {
    const message = validateField(field, values[field]);
    if (message) errors[field] = message;
  });
  return errors;
}

// Add or edit customer modal. Keeps the user's input on failure.
export default function CustomerFormModal({ mode, customer, onClose, onSaved }: Props) {
  const isEdit = mode === "edit" && !!customer;

  const [values, setValues] = useState<FormValues>({
    name: customer?.name ?? "",
    email: customer?.email ?? "",
    phone: customer?.phone ?? "",
    company: customer?.company ?? "",
  });
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [emailServerError, setEmailServerError] = useState("");

  // Guard against rapid double-clicks / double submits.
  const savingRef = useRef(false);

  const errors = validateAll(values);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [saving, onClose]);

  function setField(field: Field, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    setSubmitError("");
    if (field === "email") setEmailServerError("");
  }

  function handleBlur(field: Field) {
    setTouched((prev) => ({ ...prev, [field]: true }));
  }

  function errorFor(field: Field): string {
    if (!submitted && !touched[field]) return "";
    if (field === "email" && emailServerError) return emailServerError;
    return errors[field] ?? "";
  }

  function requestClose() {
    if (savingRef.current) return;
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setSubmitError("");

    if (Object.keys(errors).length > 0) {
      const firstInvalid = (Object.keys(errors) as Field[])[0];
      document.getElementById(`customer-${firstInvalid}`)?.focus();
      return;
    }
    if (savingRef.current) return;

    savingRef.current = true;
    setSaving(true);

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || null,
      company: values.company.trim() || null,
    };

    try {
      const saved = isEdit && customer
        ? await api.updateCustomer(customer.id, payload)
        : await api.createCustomer(payload);
      await onSaved(saved, isEdit ? "edit" : "add");
    } catch (err: any) {
      const message: string = err?.message || "Could not save the customer. Please try again.";
      const lower = message.toLowerCase();
      if (lower.includes("already exists") || lower.includes("duplicate") || lower.includes("unique")) {
        setEmailServerError("This email is already used by another customer.");
        document.getElementById("customer-email")?.focus();
      } else {
        setSubmitError(message);
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  return (
    <>
      <div className="overlay" onClick={requestClose} />
      <div
        className="modal customer-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-form-title"
      >
        <div className="modal-head">
          <div>
            <h2 id="customer-form-title">{isEdit ? "Edit customer" : "Add customer"}</h2>
            <p className="modal-sub">
              {isEdit
                ? "Update this customer's contact details."
                : "Add a customer to your workspace."}
            </p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={requestClose}
            aria-label="Close"
            disabled={saving}
          >
            <XIcon size={16} />
          </button>
        </div>

        {submitError && (
          <div className="error-banner form-error" role="alert">
            {submitError}
          </div>
        )}

        <form className="customer-form" onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="customer-name">
              Full name <span className="req" aria-hidden="true">*</span>
              <input
                id="customer-name"
                value={values.name}
                onChange={(e) => setField("name", e.target.value)}
                onBlur={() => handleBlur("name")}
                placeholder="e.g. Priya Nair"
                autoComplete="name"
                maxLength={120}
                aria-required="true"
                aria-invalid={!!errorFor("name")}
                aria-describedby={errorFor("name") ? "customer-name-error" : undefined}
                className={errorFor("name") ? "input-invalid" : undefined}
                autoFocus
              />
            </label>
            {errorFor("name") && (
              <span id="customer-name-error" className="field-error" role="alert">
                {errorFor("name")}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="customer-email">
              Email address <span className="req" aria-hidden="true">*</span>
              <input
                id="customer-email"
                type="email"
                value={values.email}
                onChange={(e) => setField("email", e.target.value)}
                onBlur={() => handleBlur("email")}
                placeholder="name@company.com"
                autoComplete="email"
                maxLength={254}
                aria-required="true"
                aria-invalid={!!errorFor("email")}
                aria-describedby={errorFor("email") ? "customer-email-error" : undefined}
                className={errorFor("email") ? "input-invalid" : undefined}
              />
            </label>
            {errorFor("email") && (
              <span id="customer-email-error" className="field-error" role="alert">
                {errorFor("email")}
              </span>
            )}
          </div>

          <div className="customer-form-grid">
            <div className="form-field">
              <label htmlFor="customer-phone">
                Phone number <span className="optional">(optional)</span>
                <input
                  id="customer-phone"
                  type="tel"
                  value={values.phone}
                  onChange={(e) => setField("phone", e.target.value)}
                  onBlur={() => handleBlur("phone")}
                  placeholder="+91 98200 11223"
                  autoComplete="tel"
                  maxLength={30}
                  aria-invalid={!!errorFor("phone")}
                  aria-describedby={errorFor("phone") ? "customer-phone-error" : undefined}
                  className={errorFor("phone") ? "input-invalid" : undefined}
                />
              </label>
              {errorFor("phone") && (
                <span id="customer-phone-error" className="field-error" role="alert">
                  {errorFor("phone")}
                </span>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="customer-company">
                Company <span className="optional">(optional)</span>
                <input
                  id="customer-company"
                  value={values.company}
                  onChange={(e) => setField("company", e.target.value)}
                  onBlur={() => handleBlur("company")}
                  placeholder="e.g. Bright Retail"
                  autoComplete="organization"
                  maxLength={120}
                  aria-invalid={!!errorFor("company")}
                  aria-describedby={errorFor("company") ? "customer-company-error" : undefined}
                  className={errorFor("company") ? "input-invalid" : undefined}
                />
              </label>
              {errorFor("company") && (
                <span id="customer-company-error" className="field-error" role="alert">
                  {errorFor("company")}
                </span>
              )}
            </div>
          </div>

          <div className="modal-foot">
            <button type="button" className="btn" onClick={requestClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving && <span className="btn-spinner" aria-hidden="true" />}
              {saving
                ? isEdit
                  ? "Saving..."
                  : "Adding..."
                : isEdit
                  ? "Save changes"
                  : "Add customer"}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
