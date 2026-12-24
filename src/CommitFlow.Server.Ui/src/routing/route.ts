import type { ReactNode } from 'react'

// Routes as data: a path pattern and what to render for it. The pattern's `:name` parameters are typed from it.

/** The parameter names in a path pattern: '/a/:x/b/:y' gives 'x' | 'y'. */
export type ParamNames<Path extends string> =
  Path extends `${string}:${infer Name}/${infer Rest}` ? Name | ParamNames<Rest>
    : Path extends `${string}:${infer Name}` ? Name
      : never

/** The parameters of a path pattern, decoded: '/repos/:repoName' gives { repoName: string }. */
export type RouteParams<Path extends string> = { [Name in ParamNames<Path>]: string }

export type Route<Path extends string = string> = {
  path: Path
  /** The page, given the path's parameters and the URL's query string (the part after '?'). */
  render(params: RouteParams<Path>, query: URLSearchParams): ReactNode
  /** 'signed-in' (the default): anyone else is sent to sign in. 'public': anyone can open it. */
  access?: 'signed-in' | 'public'
  /** 'site' (the default): beside the side menu. 'none': the page alone, e.g. the landing page. */
  layout?: 'site' | 'none'
}

/** Declares a route, typing `render`'s parameters from the path. Used in routes.tsx. */
export function route<Path extends string>(definition: Route<Path>): Route<Path> {
  return definition
}

/** The path without trailing slashes ('/home/' is '/home'), and '/' for the root. */
export function normalizePath(path: string): string {
  return path.replace(/\/+$/, '') || '/'
}

/** The path's parameters if it matches the pattern, or null. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const want = normalizePath(pattern).split('/')
  const got = normalizePath(path).split('/')
  if (want.length !== got.length) return null

  const params: Record<string, string> = {}
  for (const [i, segment] of want.entries()) {
    if (segment.startsWith(':')) {
      if (!got[i]) return null
      try {
        params[segment.slice(1)] = decodeURIComponent(got[i])
      } catch {
        return null
      }
    } else if (segment !== got[i]) {
      return null
    }
  }
  return params
}

/** The route for `path` with its parameters, or null if none matches. The first match wins. */
export function findRoute(routes: readonly Route[], path: string): { route: Route; params: Record<string, string> } | null {
  for (const candidate of routes) {
    const params = matchPath(candidate.path, path)
    if (params) return { route: candidate, params }
  }
  return null
}

/** Fills in a pattern's parameters, each percent-encoded. */
export function fillPath(pattern: string, params: Record<string, string>): string {
  return pattern.replace(/:([^/]+)/g, (_, name: string) => encodeURIComponent(params[name] ?? ''))
}
