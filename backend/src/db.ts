import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is missing. Set it in backend/.env");
}

// One pool for the whole app. A pool keeps a few database connections
// open and reuses them, instead of connecting again on every request.
export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
