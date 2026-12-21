import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { pool } from "../db";
import { Role } from "../types";

// The logged-in user we attach to every protected request.
export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface AuthRequest extends Request {
  user?: AuthUser;
  sessionJti?: string;
}

export const JWT_SECRET = process.env.JWT_SECRET || "dev-secret-change-me";

// How login works here (JWT + server-side sessions):
// 1. Login checks the password against the bcrypt hash in the database.
// 2. We sign a JWT containing the user id, role, and a session id (jti).
// 3. We ALSO save that session id in the `sessions` table.
// 4. Every protected request must pass BOTH checks: valid JWT signature
//    AND the session row still exists. Logout deletes the row, so the
//    token stops working immediately — pure JWT alone cannot do that.
export async function requireAuth(
  req: AuthRequest,
  res: Response,
  next: NextFunction
) {
  try {
    // Token can come from the httpOnly cookie (browser) or
    // the Authorization header (API clients like Postman).
    const header = req.headers.authorization;
    const token =
      (req as any).cookies?.token ||
      (header?.startsWith("Bearer ") ? header.slice(7) : null);

    if (!token) {
      return res.status(401).json({ error: "Not logged in" });
    }

    // Verify signature + expiry. Throws if tampered or expired.
    const payload = jwt.verify(token, JWT_SECRET) as any;

    // Verify the session is still alive in the database.
    const session = await pool.query(
      "SELECT id FROM sessions WHERE jti = $1 AND expires_at > now()",
      [payload.jti]
    );
    if (session.rows.length === 0) {
      return res.status(401).json({ error: "Session expired, please log in again" });
    }

    req.user = {
      id: payload.sub,
      name: payload.name,
      email: payload.email,
      role: payload.role,
    };
    req.sessionJti = payload.jti;
    next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}

// Role check. Usage: requireRole("superadmin", "admin")
// Must run AFTER requireAuth, because it reads req.user.
export function requireRole(...roles: Role[]) {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res
        .status(403)
        .json({ error: "You do not have permission to do this" });
    }
    next();
  };
}
