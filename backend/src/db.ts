import 'dotenv/config'; // loads variables from the .env file
import { Pool } from 'pg';

// A Pool keeps a few database connections open and reuses them,
// instead of opening a brand-new connection for every request.
// The whole app shares this one pool.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});
