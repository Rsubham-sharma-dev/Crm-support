// Shared shapes for the whole backend.
// Union types mean a status can ONLY be one of these exact strings.
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type Priority = "low" | "medium" | "high" | "urgent";

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  created_at: string;
}

export interface Agent {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: Priority;
  customer_id: number;
  agent_id: number | null;
  customer_name: string; // comes from JOIN with customers
  agent_name: string | null; // comes from LEFT JOIN with agents
  created_at: string;
  updated_at: string;
}

// Login roles. superadmin > admin > sales_agent.
export type Role = "superadmin" | "admin" | "sales_agent";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  created_at: string;
  // password_hash exists in the database but is never sent to clients
}

export interface Comment {
  id: number;
  ticket_id: number;
  author: string;
  body: string;
  created_at: string;
}
