import app from "./app";
import { pool } from "./db";

const PORT = Number(process.env.PORT) || 4000;

// Fail fast: check the database BEFORE starting the server.
// If the password in .env is wrong, we find out now, not on first request.
pool
  .query("SELECT 1")
  .then(() => {
    console.log("Database connected");
    app.listen(PORT, () =>
      console.log(`Backend running on http://localhost:${PORT}`)
    );
  })
  .catch((err) => {
    console.error("Database connection failed. Check DATABASE_URL in backend/.env");
    console.error(err.message);
    process.exit(1);
  });
