import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  console.error('[Error]', err);

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.errors.map((e) => ({ path: e.path.join('.'), message: e.message })),
    });
  }

  const anyErr = err as { code?: string; message?: string; status?: number };
  if (anyErr?.code === 'P2002') {
    return res.status(409).json({ error: 'A record with this unique value already exists.' });
  }
  if (anyErr?.code === 'P2025') {
    return res.status(404).json({ error: 'Requested record not found.' });
  }

  const status = anyErr?.status || 500;
  return res.status(status).json({
    error: anyErr?.message || 'Internal server error',
  });
}
