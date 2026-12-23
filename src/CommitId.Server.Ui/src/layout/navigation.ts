// The side menu's links, and which one is the current page. No React in here.
import { normalizePath } from '../routing/route.ts'
import type { StaticRoutePath } from '../routing/href.ts'

/** A menu link. Its href must be a page in routes.tsx (checked when compiling). */
export type NavLink = { label: string; href: StaticRoutePath }

/** A link, or a labelled group of links. */
export type NavEntry = NavLink | { group: string; links: NavLink[] }

/** The menu, top to bottom. */
export const SITE_NAV: readonly NavEntry[] = [
  { label: 'Home', href: '/home' },
  // Shown to every user: TideCloak refuses what they aren't allowed to do.
  {
    group: 'Admin',
    links: [
      { label: 'Git Repos', href: '/admin-dashboard/repos' },
      { label: 'Users', href: '/admin-dashboard/users' },
      { label: 'Trigger Flows', href: '/admin-dashboard/trigger-flows' },
    ],
  },
  // A section of its own, below Admin. Shown to every user too, for the same reason.
  {
    group: 'Governance',
    links: [
      // Its badge is wired in App.tsx.
      { label: 'Approvals', href: '/admin-dashboard/approvals' },
    ],
  },
  { label: 'Docs', href: '/docs' },
  { label: 'Update', href: '/update' },
]

/** The menu link for the current page, or the closest one above it; null outside the menu. */
export function currentNavHref(path: string): string | null {
  const here = normalizePath(path)
  const hrefs = SITE_NAV.flatMap(entry => ('group' in entry ? entry.links : [entry])).map(link => link.href)
  // The longest that fits, so a link nested under another still wins on its own page.
  return hrefs
    .filter(href => here === href || here.startsWith(`${href}/`))
    .sort((a, b) => b.length - a.length)[0] ?? null
}
