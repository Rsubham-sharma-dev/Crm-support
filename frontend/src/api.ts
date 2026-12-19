import { Agent, Customer, Stats, Ticket, TicketDetail, Comment } from './types';

// All API calls live in this one file, so components never write
// fetch() code themselves — they just call these functions.
const BASE_URL = import.meta.env.VITE_API_URL || '';
export async function login(email: string, password: string) {
  const response = await fetch(`${BASE_URL}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || 'Sign in failed');
  localStorage.setItem('crm-token', data.token);
  localStorage.setItem('crm-user', JSON.stringify(data.user));
  return data.user as { id: number; name: string; email: string; role: 'admin' | 'manager' | 'agent' };
}

// Small helper: does the fetch, checks for errors, returns JSON.
// <T> is a "generic": the caller says what type it expects back,
// e.g. request<Ticket[]>('/api/tickets') returns Promise<Ticket[]>.
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(BASE_URL + path, {
    headers: { 'Content-Type': 'application/json', ...(localStorage.getItem('crm-token') ? { Authorization: `Bearer ${localStorage.getItem('crm-token')}` } : {}) },
    ...options,
  });

  const data = await response.json();
  if (!response.ok) {
    // Backend sends errors as { error: "message" }
    throw new Error(data.error || 'Request failed');
  }
  return data as T;
}

export function getStats() {
  return request<Stats>('/api/stats');
}

export function getCustomers() {
  return request<Customer[]>('/api/customers');
}

export function createCustomer(body: {
  name: string;
  email: string;
  phone?: string;
  company?: string;
}) {
  return request<Customer>('/api/customers', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function getAgents() {
  return request<Agent[]>('/api/agents');
}

export function getTickets(status: string, search: string) {
  // URLSearchParams builds "?status=open&search=login" safely.
  const params = new URLSearchParams();
  if (status !== 'all') params.set('status', status);
  if (search) params.set('search', search);
  const query = params.toString();
  return request<Ticket[]>(`/api/tickets${query ? `?${query}` : ''}`);
}

export function getTicket(id: number) {
  return request<TicketDetail>(`/api/tickets/${id}`);
}

export function createTicket(body: {
  customer_id: number;
  title: string;
  description: string;
  priority: string;
}) {
  return request<Ticket>('/api/tickets', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

export function updateTicket(
  id: number,
  body: { status?: string; priority?: string; agent_id?: number | null }
) {
  return request<Ticket>(`/api/tickets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
}

export function addComment(ticketId: number, author_name: string, message: string) {
  return request<Comment>(`/api/tickets/${ticketId}/comments`, {
    method: 'POST',
    body: JSON.stringify({ author_name, message }),
  });
}
