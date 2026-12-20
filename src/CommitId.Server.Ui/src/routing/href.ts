import type { RoutePath } from '../routes.tsx'
import { fillPath, type RouteParams } from './route.ts'

/** A path some route in routes.tsx has, parameters and all, e.g. '/admin-dashboard/manage-access/:repoName'. */
export type { RoutePath }

/** A route path with no parameters: one a menu entry can point to as it is. */
export type StaticRoutePath = Exclude<RoutePath, `${string}:${string}`>

/**
 * The URL of a page of this app, checked against routes.tsx when compiling: a page that doesn't exist, or a
 * missing parameter, is a type error. Parameters are percent-encoded.
 *
 *   href('/home')                                                    // '/home'
 *   href('/admin-dashboard/manage-access/:repoName', { repoName })    // '/admin-dashboard/manage-access/a%2Fb'
 *
 * Add a hash yourself: a tabbed page opens at its tab, e.g.
 * `${href('/admin-dashboard/manage-access/:repoName', { repoName })}#users`.
 */
export function href<Path extends RoutePath>(
  path: Path,
  // The parameters may be left out only when the path has none.
  ...[params]: object extends RouteParams<Path> ? [params?: RouteParams<Path>] : [params: RouteParams<Path>]
): string {
  return fillPath(path, (params ?? {}) as Record<string, string>)
}
