/**
 * Finds the allowed methods for `requestPath` by matching against the
 * stored route map. Express path params (`:id`) are treated as wildcards.
 * Returns `fallbackMethods` when no pattern matches.
 */
export function matchAllowedMethods(
  routeMap: Map<string, Set<string>>,
  requestPath: string,
  fallbackMethods: string[],
): string[] {
  for (const [pattern, methods] of routeMap.entries()) {
    const regexStr =
      '^' +
      pattern
        .replace(/\//g, '\\/')
        .replace(/:[^/]+/g, '[^/]+') // :param → any non-slash segment
        .replace(/\*/g, '.*') +       // wildcard support
      '$';
    try {
      if (new RegExp(regexStr).test(requestPath)) {
        return [...methods];
      }
    } catch {
      // Malformed pattern — skip rather than crash
    }
  }
  return fallbackMethods;
}
