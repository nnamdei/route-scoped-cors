import { Inject, Injectable, NestMiddleware, Optional } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { routeScopedCors } from '../core/middleware';
import type { ExpressMiddlewareFn, RouteScopedCorsOptions } from '../types';
import { ROUTE_SCOPED_CORS_OPTIONS } from './tokens';

@Injectable()
export class RouteScopedCorsMiddleware implements NestMiddleware {
  private readonly handler: ExpressMiddlewareFn;

  constructor(
    @Optional() @Inject(ROUTE_SCOPED_CORS_OPTIONS) options?: RouteScopedCorsOptions,
  ) {
    this.handler = routeScopedCors(options ?? {});
  }

  use(req: Request, res: Response, next: NextFunction): void {
    this.handler(req as any, res, next);
  }
}
