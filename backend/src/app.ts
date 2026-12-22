import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import authRouter from "./routes/auth";
import customersRouter from "./routes/customers";
import agentsRouter from "./routes/agents";
import ticketsRouter from "./routes/tickets";
import { requireAuth } from "./middleware/auth";
import { errorHandler } from "./middleware/errorHandler";

const app = express();

// credentials: true lets the browser send the login cookie. With credentials,
// the origin must be exact (not "*").
app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json()); // read JSON request bodies into req.body
app.use(cookieParser()); // read cookies into req.cookies

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter); // login is public, the rest checks inside
// Everything below requires a logged-in user (JWT + live session).
app.use("/api/customers", requireAuth, customersRouter);
app.use("/api/agents", requireAuth, agentsRouter);
app.use("/api/tickets", requireAuth, ticketsRouter);

app.use(errorHandler); // always LAST: it catches errors from all routes above

export default app;
