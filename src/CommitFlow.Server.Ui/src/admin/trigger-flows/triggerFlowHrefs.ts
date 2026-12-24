import { href } from '../../routing/href.ts'
import { validateRepoName } from '../repos/repo.ts'
import { validateRoleName, type RoleScope } from '../roles/role.ts'
import { triggerFlowFor, type TriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'
import { TRIGGER_FLOW_ACTION_IDS, type TriggerFlowAction } from './flow.ts'

// The URLs of the trigger flow pages. Kept apart from the pages, so linking to them doesn't import them.

const ROLE_PARAM = 'role'
const REPO_PARAM = 'repo'
const ACTION_PARAM = 'action'

/** The URL of the Create Trigger Flow page. Its flow starts with `request`, if given. */
export function newTriggerFlowHref(request?: TriggerFlowRequest): string {
  const page = href('/admin-dashboard/trigger-flows/new')
  if (!request) return page
  const query = new URLSearchParams({ [ROLE_PARAM]: request.role, [ACTION_PARAM]: request.action })
  if (request.scope.kind === 'repo') query.set(REPO_PARAM, request.scope.repoName)
  return `${page}?${query}`
}

/** The URL of the Create Trigger Flow page, opened from a repo: only the repo's own roles can be connected. */
export function newTriggerFlowInRepoHref(repoName: string): string {
  return `${href('/admin-dashboard/trigger-flows/new')}?${new URLSearchParams({ [REPO_PARAM]: repoName })}`
}

/** The URL of a trigger flow's Edit Trigger Flow page. */
export function editTriggerFlowHref({ id }: Pick<TriggerFlow, 'id'>): string {
  return href('/admin-dashboard/trigger-flows/:id', { id: String(id) })
}

/** Where to manage a request's trigger flow: Edit Trigger Flow, or Create Trigger Flow if it has none. */
export function manageTriggerFlowHref(triggerFlows: readonly TriggerFlow[], request: TriggerFlowRequest): string {
  const triggerFlow = triggerFlowFor(triggerFlows, request)
  return triggerFlow ? editTriggerFlowHref(triggerFlow) : newTriggerFlowHref(request)
}

/** Reads the request from Create Trigger Flow's query string; null if it isn't a valid one. */
export function requestFromQuery(query: URLSearchParams): TriggerFlowRequest | null {
  const role = query.get(ROLE_PARAM)
  const scope = scopeFrom(query.get(REPO_PARAM))
  const action = query.get(ACTION_PARAM)
  if (!role || validateRoleName(role) !== null || !scope || !isTriggerFlowAction(action)) return null
  return { role, scope, action }
}

/** Reads the repo from Create Trigger Flow's query string; null if none, or not a valid name. */
export function repoFromQuery(query: URLSearchParams): string | null {
  const repoName = query.get(REPO_PARAM)
  return repoName !== null && validateRepoName(repoName) === null ? repoName : null
}

// The repo named, or global when none is; null for something that can't be a repo's name.
function scopeFrom(repoName: string | null): RoleScope | null {
  if (repoName === null) return { kind: 'global' }
  return validateRepoName(repoName) === null ? { kind: 'repo', repoName } : null
}

function isTriggerFlowAction(value: string | null): value is TriggerFlowAction {
  return (TRIGGER_FLOW_ACTION_IDS as readonly (string | null)[]).includes(value)
}
