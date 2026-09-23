import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- Express identifies error
// middleware by its 4-argument arity; `next` must stay in the signature even if unused.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: "invalid_query",
      message: "One or more query parameters are invalid.",
      details: err.flatten().fieldErrors,
    });
    return;
  }

  console.error(err);
  res.status(500).json({ error: "internal_error", message: "Something went wrong." });
}
