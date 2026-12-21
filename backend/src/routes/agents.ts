import { Router, Request, Response, NextFunction } from "express";
import { pool } from "../db";
import { Agent } from "../types";

const router = Router();

// GET /api/agents -> all support agents, A to Z
router.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<Agent>(
      "SELECT * FROM agents ORDER BY name"
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/agents -> add one agent
router.post("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name, email } = req.body ?? {};
    if (!name || !email) {
      return res.status(400).json({ error: "name and email are required" });
    }
    const result = await pool.query<Agent>(
      "INSERT INTO agents (name, email) VALUES ($1, $2) RETURNING *",
      [name, email]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
});

export default router;
