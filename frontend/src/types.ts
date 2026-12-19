// These mirror the backend types in backend/src/types.ts.
// The frontend needs its own copy because it is a separate project.

export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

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
}

export interface Ticket {
  id: number;
  customer_id: number;
  agent_id: number | null;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  customer_email?: string;
  agent_name?: string | null;
}

export interface Comment {
  id: number;
  ticket_id: number;
  author_name: string;
  message: string;
  created_at: string;
}

// Ticket detail response = a ticket plus its comments.
export interface TicketDetail extends Ticket {
  comments: Comment[];
}

export interface Stats {
  total_tickets: number;
  open: number;
  in_progress: number;
  resolved: number;
  closed: number;
  urgent_open: number;
  total_customers: number;
}
