import { Pool } from "pg";
import dotenv from "dotenv";
import path from "path";

// Prefer the project-level file populated by `neon init`; fall back to the
// backend's local .env for existing non-Neon development setups. Environment
// variables supplied by the hosting platform are left untouched by dotenv.
dotenv.config({ path: path.resolve(__dirname, "../../.env.local") });
dotenv.config({ path: path.resolve(__dirname, "../.env") });

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Link Neon or set it in backend/.env");
}

// One pool for the whole app. A pool keeps a few database connections
// open and reuses them, instead of connecting again on every request.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
