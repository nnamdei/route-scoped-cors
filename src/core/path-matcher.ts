import type { RouteMatcher } from './route-map';

/**
 * Finds the allowed methods for `requestPath` by matching against the
 * stored route map and Express route regexps. Returns `fallbackMethods`
 * when no pattern matches.
 *
 * Tries the exact path first, then progressively strips leading segments
 * (e.g. /api/user → /user → …)
 * so that routes stored with or without a global prefix both resolve correctly.
 *
 * `matchers` (raw Express route regexps) are checked first as a faster path;
 * the string-pattern routeMap is the fallback.
 */
export function matchAllowedMethods(
  routeMap: Map<string, Set<string>>,
  matchers: RouteMatcher[],
  requestPath: string,
  fallbackMethods: string[],
): string[] {
  const normalized =
    requestPath.length > 1 && requestPath.endsWith('/')
      ? requestPath.slice(0, -1)
      : requestPath;

  const candidates: string[] = [];
  const add = (p: string) => { if (!candidates.includes(p)) candidates.push(p); };

  add(normalized);

  // /api/user → /user → …
  const parts = normalized.split('/').filter(Boolean);
  for (let i = 1; i < parts.length; i++) {
    add(`/${parts.slice(i).join('/')}`);
  }

  // First pass: test raw Express route regexps (faster and avoids string reconstruction).
  for (const candidate of candidates) {
    for (const matcher of matchers) {
      try {
        if (matcher.regex.test(candidate)) {
          return [...matcher.methods];
        }
      } catch {
        // Invalid regexp — skip
      }
    }
  }

  // Second pass: string-pattern matching from the reconstructed route map.
  for (const candidate of candidates) {
    for (const [pattern, methods] of routeMap.entries()) {
      const regexStr =
        '^' +
        pattern
          .replace(/\//g, '\\/')
          .replace(/:[^/]+/g, '[^/]+') // :param → any non-slash segment
          .replace(/\*/g, '.*') +       // wildcard support
        '$';
      try {
        if (new RegExp(regexStr).test(candidate)) {
          return [...methods];
        }
      } catch {
        // Malformed pattern — skip rather than crash
      }
    }
  }

  return fallbackMethods;
}
