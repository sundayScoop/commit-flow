import { href } from '../../routing/href.ts'
import type { ManageAccessTabId } from './ManageAccessPage.tsx'

// Kept apart from ManageAccessPage.tsx, and importing only its types: its tabs link back to the page, and importing
// the page from them would make an import cycle.

/**
 * The URL of a repo's Manage Access page, opened at `tab` if given, e.g. /admin-dashboard/manage-access/a#policies.
 * Use it as a plain link: on the page it switches tab in place.
 */
export function manageAccessHref(repoName: string, tab?: ManageAccessTabId): string {
  const page = href('/admin-dashboard/manage-access/:repoName', { repoName })
  return tab ? `${page}#${tab}` : page
}
