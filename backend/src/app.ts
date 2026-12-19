import express from 'express';
import cors from 'cors';
import { customersRouter } from './routes/customers';
import { ticketsRouter, statsRouter } from './routes/tickets';
import { agentsRouter } from './routes/agents';
import { errorHandler } from './middleware/errorHandler';
import { authRouter } from './routes/auth';
import { requireAuth } from './middleware/auth';
import { allowRoles } from './middleware/auth';

// app.ts builds the Express app. server.ts starts it.
// Splitting them makes the app easy to import in tests later.
const app = express();

app.use(cors()); // allow the React page (different port) to call this API
app.use(express.json()); // parse JSON request bodies into req.body

// Quick check that the API is alive: GET http://localhost:4000/health
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth/login', authRouter);
app.use('/api', requireAuth);

app.use('/api/stats', statsRouter);
customersRouter.use(allowRoles('admin', 'manager'));
app.use('/api/customers', customersRouter);
app.use('/api/tickets', ticketsRouter);
app.use('/api/agents', agentsRouter);

// Unknown URL -> 404 JSON instead of Express's default HTML page
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found.' });
});

// Error handler must be registered LAST.
app.use(errorHandler);

export default app;
