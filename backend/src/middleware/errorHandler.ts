import { Request, Response, NextFunction } from 'express';

// One central place for errors. When a route calls next(error),
// Express skips everything else and lands here.
// (Express recognises error middleware by its 4 parameters.)
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) {
  console.error(err);

  // Postgres error code 23505 = unique_violation (e.g. duplicate email)
  const code = (err as any).code;
  if (code === '23505') {
    return res.status(400).json({ error: 'That email is already in use.' });
  }
  // 23503 = foreign_key_violation (e.g. customer_id that does not exist)
  if (code === '23503') {
    return res.status(400).json({ error: 'Related record does not exist.' });
  }

  return res.status(500).json({ error: 'Something went wrong on the server.' });
}
