import { Router, Request, Response, NextFunction } from "express";
import { pool } from "../db";
import { Ticket, Comment, TicketStatus, Priority } from "../types";
import { requireRole, AuthRequest } from "../middleware/auth";

const router = Router();

const STATUSES: TicketStatus[] = ["open", "in_progress", "resolved", "closed"];
const PRIORITIES: Priority[] = ["low", "medium", "high", "urgent"];

// Every ticket query uses this base. A ticket row only stores customer_id
// and agent_id, so we JOIN to also get the names for the UI.
// JOIN = customer must exist. LEFT JOIN = agent may be empty (unassigned).
const SELECT_TICKETS = `
  SELECT t.*, c.name AS customer_name, a.name AS agent_name
  FROM tickets t
  JOIN customers c ON c.id = t.customer_id
  LEFT JOIN agents a ON a.id = t.agent_id
`;

// GET /api/tickets?status=open&priority=urgent&search=login
router.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const status = (req.query.status as string) || null;
    const priority = (req.query.priority as string) || null;
    const search = req.query.search ? `%${req.query.search}%` : null;

    // One simple query for every filter combination.
    // "$1 IS NULL OR t.status = $1" means: if no status was sent, skip
    // this filter; otherwise the status must match. Same idea for the rest.
    const result = await pool.query<Ticket>(
      `${SELECT_TICKETS}
       WHERE ($1::text IS NULL OR t.status = $1)
         AND ($2::text IS NULL OR t.priority = $2)
         AND ($3::text IS NULL OR t.title ILIKE $3 OR t.description ILIKE $3)
       ORDER BY t.created_at DESC`,
      [status, priority, search]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/tickets/stats -> numbers for the dashboard cards
// NOTE: this route must come BEFORE "/:id", otherwise Express would
// treat the word "stats" as an id.
router.get("/stats", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    // GROUP BY counts how many tickets are in each status.
    const byStatus = await pool.query(
      "SELECT status, COUNT(*) AS count FROM tickets GROUP BY status"
    );
    const urgent = await pool.query(
      "SELECT COUNT(*) AS count FROM tickets WHERE priority = 'urgent' AND status = 'open'"
    );

    const stats = { total: 0, open: 0, in_progress: 0, resolved: 0, closed: 0, urgent_open: 0 };
    for (const row of byStatus.rows) {
      const count = Number(row.count); // COUNT comes back as a string
      stats.total += count;
      if (row.status in stats) {
        (stats as any)[row.status] = count;
      }
    }
    stats.urgent_open = Number(urgent.rows[0].count);

    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// GET /api/tickets/:id -> one ticket
router.get("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid ticket id" });
    }
    const result = await pool.query<Ticket>(
      `${SELECT_TICKETS} WHERE t.id = $1`,
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// POST /api/tickets -> create one ticket
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, description, priority, customer_id, agent_id } = req.body ?? {};

    if (!title || !customer_id) {
      return res.status(400).json({ error: "title and customer_id are required" });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: "Invalid priority" });
    }

    const result = await pool.query<Ticket>(
      `INSERT INTO tickets (title, description, priority, customer_id, agent_id)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [title, description || null, priority || "medium", customer_id, agent_id || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/tickets/:id -> update status / priority / agent / title
router.put("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid ticket id" });
    }
    const { title, description, status, priority, agent_id } = req.body ?? {};

    if (status && !STATUSES.includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }
    if (priority && !PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: "Invalid priority" });
    }

    // Read the old ticket first, so fields the client did not send
    // keep their old values instead of becoming empty.
    const existing = await pool.query<Ticket>(
      "SELECT * FROM tickets WHERE id = $1",
      [id]
    );
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    const old = existing.rows[0];

    const result = await pool.query<Ticket>(
      `UPDATE tickets
       SET title = $1, description = $2, status = $3,
           priority = $4, agent_id = $5, updated_at = now()
       WHERE id = $6 RETURNING *`,
      [
        title ?? old.title,
        description ?? old.description,
        status ?? old.status,
        priority ?? old.priority,
        agent_id === undefined ? old.agent_id : agent_id,
        id,
      ]
    );
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tickets/:id (its comments go too, ON DELETE CASCADE)
// Only admins can delete tickets.
router.delete("/:id", requireRole("superadmin", "admin"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid ticket id" });
    }
    const result = await pool.query(
      "DELETE FROM tickets WHERE id = $1 RETURNING id",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Ticket not found" });
    }
    res.json({ message: "Ticket deleted" });
  } catch (err) {
    next(err);
  }
});

// GET /api/tickets/:id/comments -> conversation on one ticket, oldest first
router.get("/:id/comments", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid ticket id" });
    }
    const result = await pool.query<Comment>(
      "SELECT * FROM comments WHERE ticket_id = $1 ORDER BY created_at ASC",
      [id]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/tickets/:id/comments -> add a reply
router.post("/:id/comments", async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid ticket id" });
    }
    const { body } = req.body ?? {};
    if (!body) {
      return res.status(400).json({ error: "body is required" });
    }
    // Author comes from the logged-in user, not from the client,
    // so nobody can post a reply pretending to be someone else.
    const author = req.user!.name;
    const result = await pool.query<Comment>(
      "INSERT INTO comments (ticket_id, author, body) VALUES ($1, $2, $3) RETURNING *",
      [id, author, body]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
