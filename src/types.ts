import type { Request, Response, NextFunction } from 'express';

export interface RouteScopedCorsOptions {
  /**
   * Methods returned for unmatched paths and preflight requests on unknown
   * routes. Defaults to the standard set: GET POST PUT PATCH DELETE OPTIONS.
   */
  fallbackMethods?: string[];
}

export type ExpressMiddlewareFn = (
  req: Request,
  res: Response,
  next: NextFunction,
) => void;
