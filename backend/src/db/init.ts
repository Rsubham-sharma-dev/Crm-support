import bcrypt from "bcryptjs";
import { pool } from "../db";

// Creates the tables and fills them with sample data.
// Safe to re-run any time: it drops the old tables first.
// Run it with: npm run db:init
async function init() {
  await pool.query(`
    DROP TABLE IF EXISTS sessions, users, comments, tickets, customers, agents CASCADE;

    CREATE TABLE users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('superadmin', 'admin', 'sales_agent')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE sessions (
      id SERIAL PRIMARY KEY,
      user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      jti TEXT NOT NULL UNIQUE,
      user_agent TEXT,
      expires_at TIMESTAMPTZ NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE customers (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      phone TEXT,
      company TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE agents (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE tickets (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      status TEXT NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
      priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
      customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      agent_id INT REFERENCES agents(id) ON DELETE SET NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );

    CREATE TABLE comments (
      id SERIAL PRIMARY KEY,
      ticket_id INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
      author TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    );
  `);
  // ON DELETE CASCADE  = delete the customer, their tickets go too.
  // ON DELETE SET NULL = delete the agent, tickets stay but unassigned.

  // Seed login accounts. Password for all three: password123
  // Only the bcrypt HASH is stored — never the plain password.
  // Change these passwords before any real deployment.
  const passwordHash = await bcrypt.hash("password123", 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES
     ('Super Admin', 'superadmin@example.com', $1, 'superadmin'),
     ('Admin', 'admin@example.com', $1, 'admin'),
     ('Sales Agent', 'salesagent@example.com', $1, 'sales_agent')`,
    [passwordHash]
  );

  const agents = await pool.query(
    `INSERT INTO agents (name, email) VALUES
     ('Priya Nair', 'priya@supportdesk.io'),
     ('Arun Kumar', 'arun@supportdesk.io'),
     ('Sneha Reddy', 'sneha@supportdesk.io'),
     ('Vikram Singh', 'vikram@supportdesk.io')
     RETURNING id`
  );

  const customers = await pool.query(
    `INSERT INTO customers (name, email, phone, company) VALUES
     ('Rahul Mehta', 'rahul@brightretail.in', '+91 98200 11223', 'Bright Retail'),
     ('Ananya Iyer', 'ananya@finlytic.com', '+91 99401 44556', 'Finlytic'),
     ('Karthik Rao', 'karthik@logiq.in', NULL, 'Logiq'),
     ('Meera Joshi', 'meera@craftly.co', '+91 98110 77889', 'Craftly'),
     ('Deepak Shah', 'deepak@medserve.in', NULL, 'MedServe'),
     ('Divya Pillai', 'divya@edunest.in', '+91 97420 33445', 'EduNest')
     RETURNING id`
  );

  const a = agents.rows.map((r: any) => r.id);
  const c = customers.rows.map((r: any) => r.id);

  const tickets = await pool.query(
    `INSERT INTO tickets (title, description, status, priority, customer_id, agent_id) VALUES
     ('Login page shows blank screen', 'After entering the OTP the page goes white. Happens on Chrome and Edge.', 'open', 'urgent', $1, $2),
     ('Invoice PDF not downloading', 'Clicking download does nothing on Chrome.', 'in_progress', 'high', $3, $4),
     ('Password reset email delayed', 'Reset mail arrived after 40 minutes.', 'open', 'medium', $5, NULL),
     ('Dashboard numbers look wrong', 'Sales total does not match the exported report.', 'open', 'high', $1, $6),
     ('Add dark mode', 'Requesting a dark theme for night shifts.', 'open', 'low', $7, NULL),
     ('Payment failed but amount deducted', 'UPI payment failed, money debited from account.', 'in_progress', 'urgent', $3, $2),
     ('Export to Excel broken', 'Export button throws a 500 error.', 'resolved', 'medium', $5, $4),
     ('Mobile app crashes on upload', 'App closes when uploading a profile photo.', 'open', 'high', $8, $6),
     ('How to add team members?', 'Need steps to invite 5 teammates.', 'closed', 'low', $7, $4),
     ('Slow report generation', 'Monthly report takes 3 minutes to load.', 'open', 'medium', $8, NULL)
     RETURNING id`,
    [c[0], a[0], c[1], a[1], c[2], a[2], c[3], c[4]]
  );

  const t = tickets.rows.map((r: any) => r.id);
  await pool.query(
    `INSERT INTO comments (ticket_id, author, body) VALUES
     ($1, 'Priya Nair', 'Reproduced it on Chrome. Checking the OTP callback now.'),
     ($1, 'Rahul Mehta', 'Thanks, our whole team is blocked on this.'),
     ($2, 'Arun Kumar', 'Refund initiated from our side, 3-5 working days.'),
     ($3, 'Arun Kumar', 'PDF service was down for 10 minutes, it is back now.')`,
    [t[0], t[5], t[1]]
  );

  console.log("Database ready: 3 login users, 4 agents, 6 customers, 10 tickets, 4 comments.");
  console.log("Logins (password: password123): superadmin@example.com / admin@example.com / salesagent@example.com");
  await pool.end();
}

init().catch((err) => {
  console.error(err);
  process.exit(1);
});
