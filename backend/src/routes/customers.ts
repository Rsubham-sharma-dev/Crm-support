import { Router, Request, Response, NextFunction } from "express";
import { pool } from "../db";
import { Customer } from "../types";
import { requireRole } from "../middleware/auth";

const router = Router();

// GET /api/customers  -> all customers, newest first
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<Customer>(
      "SELECT * FROM customers ORDER BY created_at DESC"
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/customers  -> create one customer
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, company } = req.body ?? {};

    // Validation in the app gives a clear error message.
    // The database UNIQUE constraint on email is the final guarantee.
    if (!name || !email) {
      return res.status(400).json({ error: "name and email are required" });
    }
    if (!String(email).includes("@")) {
      return res.status(400).json({ error: "email must contain @" });
    }

    // $1, $2... are placeholders. Values are sent separately and are
    // never treated as SQL, which prevents SQL injection.
    const result = await pool.query<Customer>(
      `INSERT INTO customers (name, email, phone, company)
       VALUES ($1, $2, $3, $4) RETURNING *`,
      [name, email, phone || null, company || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT /api/customers/:id  -> update one customer
router.put("/:id", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid customer id" });
    }
    const { name, email, phone, company } = req.body ?? {};
    if (!name || !email) {
      return res.status(400).json({ error: "name and email are required" });
    }
    if (!String(email).includes("@")) {
      return res.status(400).json({ error: "email must contain @" });
    }

    const result = await pool.query<Customer>(
      `UPDATE customers
       SET name = $1, email = $2, phone = $3, company = $4
       WHERE id = $5 RETURNING *`,
      [name, email, phone || null, company || null, id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Customer not found" });
    }
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/customers/:id
// The customer's tickets are deleted too (ON DELETE CASCADE in the schema).
// Only admins can delete. Sales agents get 403 here.
router.delete("/:id", requireRole("superadmin", "admin"), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    if (Number.isNaN(id)) {
      return res.status(400).json({ error: "Invalid customer id" });
    }
    const result = await pool.query(
      "DELETE FROM customers WHERE id = $1 RETURNING id",
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Customer not found" });
    }
    res.json({ message: "Customer deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
