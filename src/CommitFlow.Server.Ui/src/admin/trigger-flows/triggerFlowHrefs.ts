import { href } from '../../routing/href.ts'
import { validateRepoName } from '../repos/repo.ts'
import type { TriggerFlow } from './triggerFlow.ts'

// The URLs of the trigger flow pages. Kept apart from the pages, so linking to them doesn't import them.

const REPO_PARAM = 'repo'

/** The URL of the Create Trigger Flow page. */
export function newTriggerFlowHref(): string {
  return href('/admin-dashboard/trigger-flows/new')
}

/** The URL of the Create Trigger Flow page, opened from a repo: only the repo's own roles can be connected. */
export function newTriggerFlowInRepoHref(repoName: string): string {
  return `${newTriggerFlowHref()}?${new URLSearchParams({ [REPO_PARAM]: repoName })}`
}

/** The URL of a trigger flow's Edit Trigger Flow page. */
export function editTriggerFlowHref({ id }: Pick<TriggerFlow, 'id'>): string {
  return href('/admin-dashboard/trigger-flows/:id', { id: String(id) })
}

/** Reads the repo from Create Trigger Flow's query string; null if none, or not a valid name. */
export function repoFromQuery(query: URLSearchParams): string | null {
  const repoName = query.get(REPO_PARAM)
  return repoName !== null && validateRepoName(repoName) === null ? repoName : null
}
