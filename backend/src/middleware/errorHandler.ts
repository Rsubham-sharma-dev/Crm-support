import { Request, Response, NextFunction } from "express";

// Central error handler. Express recognizes it because it has 4 parameters.
// Route handlers call next(err) and this decides the response format.
export function errorHandler(
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  console.error(err);

  // 23505 = unique violation, e.g. two customers with the same email
  if (err && err.code === "23505") {
    return res.status(409).json({ error: "Already exists (duplicate value)" });
  }
  // 23503 = foreign key violation, e.g. ticket for a customer that does not exist
  if (err && err.code === "23503") {
    return res.status(400).json({ error: "Referenced record does not exist" });
  }

  res.status(500).json({ error: "Internal server error" });
}
