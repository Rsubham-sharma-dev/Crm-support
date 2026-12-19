import { createHmac, timingSafeEqual } from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { pool } from '../db';

export type Role = 'admin' | 'manager' | 'agent';
export interface SessionUser { id: number; name: string; email: string; role: Role; }
declare global { namespace Express { interface Request { user?: SessionUser } } }
const secret = () => {
  if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) throw new Error('JWT_SECRET must be configured in production.');
  return process.env.JWT_SECRET || 'development-only-change-this-secret';
};
export function issueToken(user: SessionUser) {
  const payload = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + 7 * 86400000 })).toString('base64url');
  return `${payload}.${createHmac('sha256', secret()).update(payload).digest('base64url')}`;
}
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, '');
  if (!token) return res.status(401).json({ error: 'Please sign in to continue.' });
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return res.status(401).json({ error: 'Invalid session.' });
  const expected = createHmac('sha256', secret()).update(payload).digest();
  let supplied: Buffer;
  try { supplied = Buffer.from(signature, 'base64url'); } catch { return res.status(401).json({ error: 'Invalid session.' }); }
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return res.status(401).json({ error: 'Invalid session.' });
  try {
    const user = JSON.parse(Buffer.from(payload, 'base64url').toString()) as SessionUser & { exp: number };
    if (user.exp < Date.now()) return res.status(401).json({ error: 'Session expired. Please sign in again.' });
    req.user = user; next();
  } catch { return res.status(401).json({ error: 'Invalid session.' }); }
}
export function allowRoles(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => roles.includes(req.user?.role as Role)
    ? next() : res.status(403).json({ error: 'Your role cannot perform this action.' });
}

export async function requireAssignedTicket(req: Request, res: Response, next: NextFunction) {
  if (req.user?.role !== 'agent') return next();
  try {
    const result = await pool.query(
      `SELECT 1 FROM tickets t JOIN agents a ON a.id = t.agent_id
       WHERE t.id = $1 AND LOWER(a.email) = LOWER($2)`,
      [req.params.id, req.user.email]
    );
    if (!result.rowCount) return res.status(404).json({ error: 'Ticket not found.' });
    next();
  } catch (error) { next(error); }
}
