// Same shapes as the backend. TypeScript checks our UI code against
// these, so a typo like ticket.statsu is caught before running.
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";
export type Priority = "low" | "medium" | "high" | "urgent";

export interface Ticket {
  id: number;
  title: string;
  description: string | null;
  status: TicketStatus;
  priority: Priority;
  customer_id: number;
  agent_id: number | null;
  customer_name: string;
  agent_name: string | null;
  created_at: string;
  updated_at: string;
}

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

export interface Comment {
  id: number;
  ticket_id: number;
  author: string;
  body: string;
  created_at: string;
}

export type Role = "superadmin" | "admin" | "sales_agent";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface SessionInfo {
  id: number;
  user_agent: string | null;
  created_at: string;
  expires_at: string;
  current: boolean;
}

export interface Stats {
  total: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  urgent_open: number;
}
