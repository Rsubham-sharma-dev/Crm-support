import { Router, Request, Response, NextFunction } from 'express';
import { pool } from '../db';
import { Customer, Ticket } from '../types';
import { allowRoles } from '../middleware/auth';

export const customersRouter = Router();

// GET /api/customers            -> all customers
// GET /api/customers?search=rav -> only customers matching "rav"
customersRouter.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const search = (req.query.search as string) || '';

    // $1 is a placeholder. The value is sent separately, so user input
    // can never change the SQL itself. This prevents SQL injection.
    const result = await pool.query<Customer>(
      `SELECT * FROM customers
       WHERE name ILIKE $1 OR email ILIKE $1 OR company ILIKE $1
       ORDER BY created_at DESC`,
      [`%${search}%`]
    );

    res.json(result.rows);
  } catch (err) {
    next(err); // hand the error to errorHandler middleware
  }
});

// POST /api/customers  { name, email, phone?, company? }
customersRouter.post('/', allowRoles('admin','manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, company } = req.body;

    // Simple manual validation: check required fields are present.
    if (!name || !email) {
      return res.status(400).json({ error: 'name and email are required.' });
    }
    if (!email.includes('@')) {
      return res.status(400).json({ error: 'email must contain @.' });
    }

    const result = await pool.query<Customer>(
      `INSERT INTO customers (name, email, phone, company)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [name, email, phone || null, company || null]
    );

    // 201 = Created. RETURNING * gives back the inserted row (with its id).
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET /api/customers/:id  -> one customer + all their tickets
customersRouter.get('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);

    const customerResult = await pool.query<Customer>(
      'SELECT * FROM customers WHERE id = $1',
      [id]
    );
    if (customerResult.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }

    const ticketsResult = await pool.query<Ticket>(
      'SELECT * FROM tickets WHERE customer_id = $1 ORDER BY created_at DESC',
      [id]
    );

    // Spread the customer fields and add a tickets array next to them.
    res.json({ ...customerResult.rows[0], tickets: ticketsResult.rows });
  } catch (err) {
    next(err);
  }
});

// PUT /api/customers/:id  { name, email, phone?, company? }
customersRouter.put('/:id', allowRoles('admin','manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const { name, email, phone, company } = req.body;

    if (!name || !email) {
      return res.status(400).json({ error: 'name and email are required.' });
    }

    const result = await pool.query<Customer>(
      `UPDATE customers
       SET name = $1, email = $2, phone = $3, company = $4
       WHERE id = $5
       RETURNING *`,
      [name, email, phone || null, company || null, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/customers/:id
// Their tickets and comments are deleted automatically (ON DELETE CASCADE).
customersRouter.delete('/:id', allowRoles('admin'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);

    const result = await pool.query('DELETE FROM customers WHERE id = $1', [id]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: 'Customer not found.' });
    }
    res.json({ message: 'Customer deleted.' });
  } catch (err) {
    next(err);
  }
});
