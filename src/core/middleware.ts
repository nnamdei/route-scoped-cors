import type { Request, Response, NextFunction } from 'express';
import type { RouteScopedCorsOptions, ExpressMiddlewareFn } from '../types';
import { buildRouteMap, RouteMatcher } from './route-map';
import { matchAllowedMethods } from './path-matcher';

const DEFAULT_FALLBACK_METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'];

/**
 * Returns an Express middleware function that overrides
 * `Access-Control-Allow-Methods` with the exact set of HTTP methods
 * registered for the matched route.
 *
 * The route map is built lazily on the first request so all routes are
 * guaranteed to be registered in the Express router before inspection.
 *
 * @example
 * // Express
 * app.use(routeScopedCors());
 *
 * // Express with options
 * app.use(routeScopedCors({ fallbackMethods: ['GET', 'POST', 'OPTIONS'] }));
 */
export function routeScopedCors(options: RouteScopedCorsOptions = {}): ExpressMiddlewareFn {
  const fallbackMethods = options.fallbackMethods ?? DEFAULT_FALLBACK_METHODS;
  let routeMap: Map<string, Set<string>> | null = null;
  let routeMatchers: RouteMatcher[] = [];

  return function routeScopedCorsMiddleware(
    req: Request & { app?: any },
    res: Response,
    next: NextFunction,
  ): void {
    if (!routeMap) {
      const result = buildRouteMap(req.app);
      routeMap = result.map;
      routeMatchers = result.matchers;
    }

    // req.path is relative to the middleware's mount point; req.originalUrl is
    // always the full path from root regardless of where the middleware is mounted.
    const fullPath = (req as any).originalUrl?.split('?')[0] ?? req.path;
    const allowedMethods = matchAllowedMethods(routeMap, routeMatchers, fullPath, fallbackMethods);

    res.setHeader('Access-Control-Allow-Methods', allowedMethods.join(', '));

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    if (!allowedMethods.includes(req.method.toUpperCase())) {
      const actualMethods = allowedMethods.filter((m) => m !== 'OPTIONS');
      res.setHeader('Allow', actualMethods.join(', '));
      res.status(405).json({
        statusCode: 405,
        message: 'Method Not Allowed',
        error: `${req.method} is not supported on this resource. Allowed: ${actualMethods.join(', ')}`,
      });
      return;
    }

    next();
  };
}

/**
 * Installs `routeScopedCors` onto an Express (or Connect-compatible) app.
 * Equivalent to calling `app.use(routeScopedCors(options))`.
 *
 * @example
 * import express from 'express';
 * import { install } from 'route-scoped-cors';
 *
 * const app = express();
 * install(app);
 */
export function install(app: any, options?: RouteScopedCorsOptions): void {
  if (typeof app?.use !== 'function') {
    throw new Error(
      '[route-scoped-cors] install() requires an Express or Connect-compatible application instance.',
    );
  }
  app.use(routeScopedCors(options));
}
