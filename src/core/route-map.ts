export interface RouteMatcher {
  regex: RegExp;
  methods: Set<string>;
}

export interface RouteMapResult {
  map: Map<string, Set<string>>;
  matchers: RouteMatcher[];
}

/**
 * Walks the Express _router.stack recursively to build:
 *  - a map of route path-pattern → Set of uppercase HTTP methods
 *  - a list of raw Express route regexps paired with their method sets,
 *    used as a faster first-pass matcher before falling back to string patterns.
 *
 * Built lazily on the first request so that all routes are guaranteed
 * to be registered before inspection.
 */
export function buildRouteMap(expressApp: any): RouteMapResult {
  const map = new Map<string, Set<string>>();
  const matchers: RouteMatcher[] = [];

  const normalizePath = (value: string): string => {
    const normalized = String(value || '').replace(/\/+/g, '/');
    if (normalized.length > 1 && normalized.endsWith('/')) {
      return normalized.slice(0, -1);
    }
    return normalized || '/';
  };

  const walkLayer = (layer: any, prefix = ''): void => {
    if (layer.route) {
      const path = normalizePath(prefix + String(layer.route.path ?? ''));
      const methods = new Set<string>(
        (Object.keys(layer.route.methods) as string[])
          .filter((m) => m !== '_all' && layer.route.methods[m])
          .map((m) => m.toUpperCase()),
      );
      // OPTIONS is always required for CORS preflight
      methods.add('OPTIONS');

      const existing = map.get(path);
      if (existing) {
        methods.forEach((m) => existing.add(m));
      } else {
        map.set(path, methods);
      }

      // Store the raw Express route regexp for faster first-pass matching.
      const routeRegexp: RegExp | undefined = layer.regexp;
      if (routeRegexp instanceof RegExp) {
        matchers.push({ regex: routeRegexp, methods });
      }
    } else if (layer.handle?.stack) {
      // Nested router: extract the path segment from the compiled regexp.
      // Express compiles router paths into regexps like: ^\/segment\/?(?=\/|$)
      const src: string = layer.regexp?.source ?? '';
      const match = src.match(/^\^\\\/([^\\?$/]*)/);
      const segment = match ? `/${match[1].replace(/\\\//g, '/')}` : '';
      (layer.handle.stack as any[]).forEach((child) =>
        walkLayer(child, prefix + segment),
      );
    }
  };

  const stack: any[] = expressApp?._router?.stack ?? [];
  stack.forEach((layer) => walkLayer(layer));
  return { map, matchers };
}
