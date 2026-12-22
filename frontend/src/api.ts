import { Ticket, Customer, Agent, Comment, Stats, User, SessionInfo } from "./types";

// All backend calls live in this one file. Components never call
// fetch directly, they call api.something().
const BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

// Generic helper: request<Ticket[]> means "the response is a Ticket array".
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    credentials: "include", // send the httpOnly login cookie
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as any).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  // Auth. Login sets an httpOnly cookie; the browser sends it back
  // automatically because of credentials: "include" above.
  login: (email: string, password: string) =>
    request<{ user: User; token: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  logout: () => request("/api/auth/logout", { method: "POST" }),
  me: () => request<{ user: User }>("/api/auth/me"),
  getSessions: () => request<SessionInfo[]>("/api/auth/sessions"),
  revokeSession: (id: number) =>
    request(`/api/auth/sessions/${id}`, { method: "DELETE" }),

  getTickets: (params = "") => request<Ticket[]>(`/api/tickets${params}`),
  getStats: () => request<Stats>("/api/tickets/stats"),
  createTicket: (body: unknown) =>
    request<Ticket>("/api/tickets", { method: "POST", body: JSON.stringify(body) }),
  updateTicket: (id: number, body: unknown) =>
    request<Ticket>(`/api/tickets/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteTicket: (id: number) =>
    request(`/api/tickets/${id}`, { method: "DELETE" }),

  getComments: (ticketId: number) =>
    request<Comment[]>(`/api/tickets/${ticketId}/comments`),
  addComment: (ticketId: number, body: unknown) =>
    request<Comment>(`/api/tickets/${ticketId}/comments`, {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getCustomers: () => request<Customer[]>("/api/customers"),
  createCustomer: (body: unknown) =>
    request<Customer>("/api/customers", { method: "POST", body: JSON.stringify(body) }),
  updateCustomer: (id: number, body: unknown) =>
    request<Customer>(`/api/customers/${id}`, { method: "PUT", body: JSON.stringify(body) }),
  deleteCustomer: (id: number) =>
    request(`/api/customers/${id}`, { method: "DELETE" }),

  getAgents: () => request<Agent[]>("/api/agents"),
  createAgent: (body: unknown) =>
    request<Agent>("/api/agents", { method: "POST", body: JSON.stringify(body) }),
};
