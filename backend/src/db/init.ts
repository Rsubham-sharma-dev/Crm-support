import 'dotenv/config';
import { pool } from '../db';
import { randomBytes, scryptSync } from 'crypto';

// Run once with:  npm run db:init
// It DROPS the tables if they exist, recreates them, and inserts
// sample data. Safe to re-run whenever you want a clean start.

const schema = `
DROP TABLE IF EXISTS comments;
DROP TABLE IF EXISTS tickets;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS agents;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'manager', 'agent')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- People who raise support issues.
CREATE TABLE customers (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  phone VARCHAR(20),
  company VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Support team members who solve tickets.
CREATE TABLE agents (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL
);

-- One support issue. customer_id links the ticket to its customer,
-- agent_id links it to the agent solving it (NULL = unassigned).
CREATE TABLE tickets (
  id SERIAL PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  agent_id INT REFERENCES agents(id) ON DELETE SET NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority VARCHAR(10) NOT NULL DEFAULT 'medium'
    CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Conversation on a ticket (replies from agents and customers).
CREATE TABLE comments (
  id SERIAL PRIMARY KEY,
  ticket_id INT NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  author_name VARCHAR(100) NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);
`;

const seed = `
INSERT INTO agents (name, email) VALUES
  ('Priya Nair', 'priya@support.com'),
  ('Arjun Mehta', 'arjun@support.com'),
  ('Sara Thomas', 'sara@support.com');

INSERT INTO customers (name, email, phone, company) VALUES
  ('Ravi Kumar', 'ravi@acmetech.com', '9876543210', 'Acme Tech'),
  ('Ananya Sharma', 'ananya@brightlabs.io', '9123456780', 'Bright Labs'),
  ('Mohammed Faiz', 'faiz@shopkart.in', '9988776655', 'ShopKart'),
  ('Divya Reddy', 'divya@healthplus.com', '9001122334', 'HealthPlus'),
  ('Karan Patel', 'karan@finflow.app', '9554433221', 'FinFlow');

-- Customer and agent ids are 1..5 / 1..3 in insertion order.
INSERT INTO tickets (customer_id, agent_id, title, description, status, priority) VALUES
  (1, 1, 'Cannot log in after password reset',
   'I reset my password using the email link, but login still says invalid credentials. Tried twice.',
   'in_progress', 'high'),
  (2, NULL, 'Charged twice for the same order',
   'My card was charged two times for order #4521. Please refund the duplicate charge.',
   'open', 'urgent'),
  (3, 2, 'App crashes when opening reports page',
   'Every time I open the reports page the app closes. Android 14, app version 3.2.1.',
   'in_progress', 'high'),
  (4, NULL, 'How do I export patient data to CSV?',
   'We need a monthly CSV export for our records. I cannot find the export option in settings.',
   'open', 'low'),
  (5, 3, 'Refund not received after 10 days',
   'Refund for the cancelled subscription was promised in 5 days. It has been 10 days and nothing arrived.',
   'open', 'medium'),
  (1, 1, 'Invoice shows wrong GST number',
   'Our GST number on last month''s invoice is incorrect. Please reissue it with the correct number.',
   'resolved', 'medium'),
  (2, 3, 'Team member cannot access shared workspace',
   'I invited a teammate but she gets an access denied error when opening the workspace.',
   'resolved', 'medium'),
  (3, 2, 'Feature request: dark mode',
   'Our team works night shifts. A dark mode option would really help.',
   'closed', 'low');

INSERT INTO comments (ticket_id, author_name, message) VALUES
  (1, 'Priya Nair', 'Hi Ravi, sorry for the trouble. Can you try clearing your browser cache and logging in again?'),
  (1, 'Ravi Kumar', 'Tried that, still the same error on Chrome and Firefox.'),
  (1, 'Priya Nair', 'Thanks for checking. I found an issue with reset links expiring early — our team is fixing it today.'),
  (3, 'Arjun Mehta', 'Hi Faiz, we reproduced the crash. It happens when a report has more than 1000 rows. Fix is in progress.'),
  (6, 'Priya Nair', 'Corrected invoice has been emailed to you. Please confirm it looks right.'),
  (6, 'Ravi Kumar', 'Received, looks correct now. Thank you!');
`;

async function init() {
  try {
    await pool.query(schema);
    await pool.query(seed);
    for (const user of [
      { name: 'Alex Morgan', email: 'admin@support.com', password: 'Admin123!', role: 'admin' },
      { name: 'Priya Nair', email: 'priya@support.com', password: 'Agent123!', role: 'agent' },
      { name: 'Jordan Lee', email: 'manager@support.com', password: 'Manager123!', role: 'manager' },
    ]) {
      const salt = randomBytes(16).toString('hex');
      const password_hash = `${salt}:${scryptSync(user.password, salt, 64).toString('hex')}`;
      await pool.query('INSERT INTO users (name,email,password_hash,role) VALUES ($1,$2,$3,$4)', [user.name,user.email,password_hash,user.role]);
    }
    console.log('Database ready: tables created and sample data inserted.');
  } catch (err) {
    console.error('Database init failed:', err);
    process.exit(1);
  } finally {
    await pool.end(); // close connections so the script can exit
  }
}

init();
