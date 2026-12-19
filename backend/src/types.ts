// Shared TypeScript types for the whole backend.
//
// An "interface" describes the shape of an object: which fields it has
// and what type each field is. If you try to use a field that is not
// listed here, TypeScript shows an error before you even run the code.

// A "union type": status can ONLY be one of these four strings.
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string | null; // "string | null" = either text, or no value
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
  agent_id: number | null; // null = nobody assigned yet
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  created_at: string;
  updated_at: string;
  // These two come from JOINs in the ticket list query, so they are
  // not columns on the tickets table itself.
  customer_name?: string; // "?" means the field is optional
  agent_name?: string | null;
}

export interface Comment {
  id: number;
  ticket_id: number;
  author_name: string;
  message: string;
  created_at: string;
}
