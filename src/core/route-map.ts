/**
 * Walks the Express _router.stack recursively to build a map of
 * route path-pattern → Set of uppercase HTTP methods.
 *
 * Built lazily on the first request so that all routes are guaranteed
 * to be registered before inspection.
 */
export function buildRouteMap(expressApp: any): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();

  const walkLayer = (layer: any, prefix = ''): void => {
    if (layer.route) {
      const path = (prefix + (layer.route.path as string)).replace(/\/+/g, '/');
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
  return map;
}
