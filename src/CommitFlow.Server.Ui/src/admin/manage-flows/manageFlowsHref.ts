import { href } from '../../routing/href.ts'
import type { ManageFlowsTabId } from './ManageFlowsPage.tsx'

// Kept apart from the page to avoid an import cycle with its tabs.

/** The URL of a repo's Manage Flows page, at `tab` if given. */
export function manageFlowsHref(repoName: string, tab?: ManageFlowsTabId): string {
  const page = href('/admin-dashboard/manage-flows/:repoName', { repoName })
  return tab ? `${page}#${tab}` : page
}
