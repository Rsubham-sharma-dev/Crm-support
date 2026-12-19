import { Router, Request, Response, NextFunction } from 'express';
import { pool } from '../db';
import { Ticket, Comment } from '../types';
import { allowRoles, requireAssignedTicket } from '../middleware/auth';

export const ticketsRouter = Router();

const VALID_STATUSES = ['open', 'in_progress', 'resolved', 'closed'];
const VALID_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

// GET /api/tickets?status=open&priority=high&search=login
// All filters are optional and can be combined.
ticketsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, priority, search } = req.query;

    // We build the WHERE clause step by step, only adding a condition
    // when that filter was actually sent. Values always go through
    // placeholders ($1, $2, ...) so the query stays injection-safe.
    const conditions: string[] = [];
    const values: string[] = [];

    if (status) {
      values.push(status as string);
      conditions.push(`t.status = $${values.length}`);
    }
    if (priority) {
      values.push(priority as string);
      conditions.push(`t.priority = $${values.length}`);
    }
    if (search) {
      values.push(`%${search}%`);
      conditions.push(`(t.title ILIKE $${values.length} OR t.description ILIKE $${values.length} OR c.name ILIKE $${values.length} OR c.email ILIKE $${values.length})`);
    }
    if (req.user?.role === 'agent') {
      values.push(req.user.email);
      conditions.push(`EXISTS (SELECT 1 FROM agents own_agent WHERE own_agent.id = t.agent_id AND LOWER(own_agent.email) = LOWER($${values.length}))`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    // JOIN brings in the customer and agent names, so the frontend
    // does not need extra requests just to show who a ticket belongs to.
    // LEFT JOIN for agents because agent_id can be NULL (unassigned).
    const result = await pool.query<Ticket>(
      `SELECT t.*, c.name AS customer_name, a.name AS agent_name
       FROM tickets t
       JOIN customers c ON c.id = t.customer_id
       LEFT JOIN agents a ON a.id = t.agent_id
       ${where}
       ORDER BY t.created_at DESC`,
      values
    );

    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/stats -> numbers for the dashboard cards
// (Defined here and mounted at /api/stats in app.ts, before /api/tickets,
// so "stats" is never mistaken for a ticket id.)
export const statsRouter = Router();

statsRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    // COUNT(*) FILTER (WHERE ...) counts only rows matching the condition.
    // This gets every number we need in ONE query.
    const result = await pool.query(
      `SELECT
         COUNT(*)::int AS total_tickets,
         COUNT(*) FILTER (WHERE status = 'open')::int AS open,
         COUNT(*) FILTER (WHERE status = 'in_progress')::int AS in_progress,
         COUNT(*) FILTER (WHERE status = 'resolved')::int AS resolved,
         COUNT(*) FILTER (WHERE status = 'closed')::int AS closed,
         COUNT(*) FILTER (WHERE priority = 'urgent' AND status IN ('open', 'in_progress'))::int AS urgent_open,
         CASE WHEN $2::boolean THEN
           (SELECT COUNT(DISTINCT t.customer_id)::int FROM tickets t JOIN agents a ON a.id = t.agent_id WHERE LOWER(a.email) = LOWER($1))
         ELSE (SELECT COUNT(*)::int FROM customers) END AS total_customers
       FROM tickets
       WHERE ($2::boolean = FALSE OR agent_id IN (SELECT id FROM agents WHERE LOWER(email) = LOWER($1)))`,
      [req.user?.email || '', req.user?.role === 'agent']
    );

    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// POST /api/tickets  { customer_id, title, description, priority?, agent_id? }
ticketsRouter.post('/', allowRoles('admin','manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { customer_id, title, description, priority, agent_id } = req.body;

    if (!customer_id || !title || !description) {
      return res
        .status(400)
        .json({ error: 'customer_id, title and description are required.' });
    }
    if (priority && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Invalid priority.' });
    }

    const result = await pool.query<Ticket>(
      `INSERT INTO tickets (customer_id, agent_id, title, description, priority)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [customer_id, agent_id || null, title, description, priority || 'medium']
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/tickets/:id -> one ticket + its comments (oldest first)
ticketsRouter.get('/:id', requireAssignedTicket, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);

    const ticketResult = await pool.query<Ticket>(
      `SELECT t.*, c.name AS customer_name, c.email AS customer_email,
              a.name AS agent_name
       FROM tickets t
       JOIN customers c ON c.id = t.customer_id
       LEFT JOIN agents a ON a.id = t.agent_id
       WHERE t.id = $1`,
      [id]
    );
    if (ticketResult.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const commentsResult = await pool.query<Comment>(
      'SELECT * FROM comments WHERE ticket_id = $1 ORDER BY created_at ASC',
      [id]
    );

    res.json({ ...ticketResult.rows[0], comments: commentsResult.rows });
  } catch (err) {
    next(err);
  }
});

// PUT /api/tickets/:id
// Send any of: title, description, status, priority, agent_id
// Fields you do not send keep their current value.
ticketsRouter.put('/:id', allowRoles('admin','manager','agent'), requireAssignedTicket, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const { title, description, status, priority, agent_id } = req.body;
    if (req.user?.role === 'agent' && (title !== undefined || description !== undefined || priority !== undefined || agent_id !== undefined)) {
      return res.status(403).json({ error: 'Agents can update status on assigned tickets only.' });
    }

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid status.' });
    }
    if (priority && !VALID_PRIORITIES.includes(priority)) {
      return res.status(400).json({ error: 'Invalid priority.' });
    }

    // COALESCE($1, title) means: use $1 if it is not NULL, else keep title.
    // agent_id is special: sending null should UNassign the agent, so for
    // that field we check "was the key sent at all?" with the `in` operator.
    const agentWasSent = 'agent_id' in req.body;

    const result = await pool.query<Ticket>(
      `UPDATE tickets SET
         title = COALESCE($1, title),
         description = COALESCE($2, description),
         status = COALESCE($3, status),
         priority = COALESCE($4, priority),
         agent_id = CASE WHEN $5 THEN $6 ELSE agent_id END,
         updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        title || null,
        description || null,
        status || null,
        priority || null,
        agentWasSent,
        agent_id ?? null,
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/tickets/:id  (comments are removed by ON DELETE CASCADE)
ticketsRouter.delete('/:id', allowRoles('admin','manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query('DELETE FROM tickets WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }
    res.json({ message: 'Ticket deleted.' });
  } catch (err) {
    next(err);
  }
});

// POST /api/tickets/:id/comments  { author_name, message }
ticketsRouter.post('/:id/comments', allowRoles('admin','manager','agent'), requireAssignedTicket, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const ticketId = Number(req.params.id);
    const { message } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'message is required.' });
    }

    // Check the ticket exists first, so we can return a clean 404
    // instead of a raw database foreign-key error.
    const ticket = await pool.query('SELECT id FROM tickets WHERE id = $1', [ticketId]);
    if (ticket.rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const result = await pool.query<Comment>(
      `INSERT INTO comments (ticket_id, author_name, message)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [ticketId, req.user?.name || 'Support', message]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});
