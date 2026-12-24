import { href } from '../../routing/href.ts'
import type { ManageAccessTabId } from './ManageAccessPage.tsx'

// Kept apart from the page to avoid an import cycle with its tabs.

/** The URL of a repo's Manage Access page, at `tab` if given. */
export function manageAccessHref(repoName: string, tab?: ManageAccessTabId): string {
  const page = href('/admin-dashboard/manage-access/:repoName', { repoName })
  return tab ? `${page}#${tab}` : page
}
