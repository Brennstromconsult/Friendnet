import type { NextFunction, Request, RequestHandler, Response } from "express";

/**
 * Express 4 ignores rejected promises from async handlers — an uncaught throw
 * becomes an unhandledRejection and kills the process. Every async route or
 * middleware must be wrapped in this so errors reach the error middleware.
 */
export function ah(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>
): RequestHandler {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}
