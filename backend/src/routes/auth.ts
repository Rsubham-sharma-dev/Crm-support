import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { pool } from "../db";
import { Role } from "../types";
import { requireAuth, requireRole, AuthRequest, JWT_SECRET } from "../middleware/auth";

const router = Router();
const ROLES: Role[] = ["superadmin", "admin", "sales_agent"];
const SESSION_DAYS = 7;

// POST /api/auth/login  { email, password }
router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body ?? {};
    if (!email || !password) {
      return res.status(400).json({ error: "email and password are required" });
    }

    const result = await pool.query(
      "SELECT id, name, email, password_hash, role FROM users WHERE email = $1",
      [String(email).toLowerCase().trim()]
    );
    const user = result.rows[0];

    // Same error for "no such user" and "wrong password", so attackers
    // cannot guess which emails exist.
    // bcrypt.compare hashes the typed password and compares it with the
    // stored hash. The plain password is never stored anywhere.
    const passwordOk = user
      ? await bcrypt.compare(String(password), user.password_hash)
      : false;
    if (!user || !passwordOk) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    // Create a session: one row per login (per device/browser).
    const jti = crypto.randomUUID();
    const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await pool.query(
      "INSERT INTO sessions (user_id, jti, user_agent, expires_at) VALUES ($1, $2, $3, $4)",
      [user.id, jti, req.headers["user-agent"] || null, expiresAt]
    );

    // Sign the JWT. Payload is readable by anyone, so NEVER put the
    // password or hash inside it — only id, name, email, role, session id.
    const token = jwt.sign(
      { sub: user.id, name: user.name, email: user.email, role: user.role, jti },
      JWT_SECRET,
      { expiresIn: `${SESSION_DAYS}d` }
    );

    // httpOnly cookie: JavaScript cannot read it, which protects the
    // token from XSS attacks. We also return the token in JSON for
    // API clients that prefer the Authorization header.
    res.cookie("token", token, {
      httpOnly: true,
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    });

    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout -> deletes the session row, token dies instantly
router.post("/logout", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await pool.query("DELETE FROM sessions WHERE jti = $1", [req.sessionJti]);
    res.clearCookie("token");
    res.json({ message: "Logged out" });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me -> who am I? (frontend calls this on page load)
router.get("/me", requireAuth, (req: AuthRequest, res: Response) => {
  res.json({ user: req.user });
});

// GET /api/auth/sessions -> my active logins (devices)
router.get("/sessions", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const result = await pool.query(
      `SELECT id, jti, user_agent, created_at, expires_at
       FROM sessions
       WHERE user_id = $1 AND expires_at > now()
       ORDER BY created_at DESC`,
      [req.user!.id]
    );
    // Mark which session is THIS device, so the UI can label it.
    const sessions = result.rows.map((s: any) => ({
      id: s.id,
      user_agent: s.user_agent,
      created_at: s.created_at,
      expires_at: s.expires_at,
      current: s.jti === req.sessionJti,
    }));
    res.json(sessions);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/auth/sessions/:id -> revoke one of my sessions (log that device out)
router.delete("/sessions/:id", requireAuth, async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const id = Number(req.params.id);
    const result = await pool.query(
      "DELETE FROM sessions WHERE id = $1 AND user_id = $2 RETURNING id",
      [id, req.user!.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Session not found" });
    }
    res.json({ message: "Session revoked" });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/users -> list login accounts (admins only, never hashes)
router.get(
  "/users",
  requireAuth,
  requireRole("superadmin", "admin"),
  async (_req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await pool.query(
        "SELECT id, name, email, role, created_at FROM users ORDER BY id"
      );
      res.json(result.rows);
    } catch (err) {
      next(err);
    }
  }
);

// POST /api/auth/users -> create a login account (superadmin only)
router.post(
  "/users",
  requireAuth,
  requireRole("superadmin"),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { name, email, password, role } = req.body ?? {};
      if (!name || !email || !password || !role) {
        return res
          .status(400)
          .json({ error: "name, email, password and role are required" });
      }
      if (!ROLES.includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
      }
      if (String(password).length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }

      // bcrypt.hash with 10 salt rounds: slow on purpose, so brute-force
      // guessing is expensive. Only the hash goes into the database.
      const passwordHash = await bcrypt.hash(String(password), 10);
      const result = await pool.query(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, role, created_at`,
        [name, String(email).toLowerCase().trim(), passwordHash, role]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      next(err);
    }
  }
);

export default router;
