import { Router, Request, Response, NextFunction } from 'express';
import { pool } from '../db';
import { Agent } from '../types';
import { allowRoles } from '../middleware/auth';

export const agentsRouter = Router();

// GET /api/agents -> support team members (used for the assign dropdown)
agentsRouter.get('/', allowRoles('admin', 'manager'), async (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query<Agent>('SELECT * FROM agents ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
});
