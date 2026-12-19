import 'dotenv/config';
import app from './app';
import { pool } from './db';

const PORT = process.env.PORT || 4000;

async function start() {
  try {
    await pool.query('SELECT 1');
    const server = app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
    server.on('error', (error: NodeJS.ErrnoException) => {
      console.error(error.code === 'EADDRINUSE' ? `Port ${PORT} is already in use. Stop the other API process or set PORT.` : error);
      process.exit(1);
    });
  } catch (error) {
    console.error('Cannot connect to PostgreSQL. Start Docker with "docker compose up -d", then run "npm run db:init". Check DATABASE_URL in backend/.env.', error);
    process.exit(1);
  }
}
start();
