import { Router } from 'express';
import { scryptSync, timingSafeEqual } from 'crypto';
import { pool } from '../db';
import { issueToken, SessionUser } from '../middleware/auth';

export const authRouter = Router();
authRouter.post('/', async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const result = await pool.query('SELECT id, name, email, role, password_hash FROM users WHERE email = $1', [email]);
    const user = result.rows[0];
    if (!user || !password) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const [salt, hash] = user.password_hash.split(':');
    const actual = scryptSync(password, salt, 64);
    if (actual.length !== Buffer.from(hash, 'hex').length || !timingSafeEqual(actual, Buffer.from(hash, 'hex'))) return res.status(401).json({ error: 'Email or password is incorrect.' });
    const session: SessionUser = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ token: issueToken(session), user: session });
  } catch (err) { next(err); }
});
authRouter.get('/me', (req, res) => res.json({ user: req.user }));
