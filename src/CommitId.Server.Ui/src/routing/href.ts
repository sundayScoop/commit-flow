import type { RoutePath } from '../routes.tsx'
import { fillPath, type RouteParams } from './route.ts'

/** A route's path, parameters and all. */
export type { RoutePath }

/** A route path with no parameters: one a menu entry can point to as it is. */
export type StaticRoutePath = Exclude<RoutePath, `${string}:${string}`>

/**
 * The URL of a page, checked when compiling: an unknown page or a missing parameter is a type error.
 *
 *   href('/admin-dashboard/manage-access/:repoName', { repoName })
 */
export function href<Path extends RoutePath>(
  path: Path,
  // The parameters may be left out only when the path has none.
  ...[params]: object extends RouteParams<Path> ? [params?: RouteParams<Path>] : [params: RouteParams<Path>]
): string {
  return fillPath(path, (params ?? {}) as Record<string, string>)
}
