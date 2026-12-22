import type { ChangeRequest } from '../../api/tidecloak/changeRequests.ts'
import { displayName } from '../../api/tidecloak/users.ts'
import { countText } from '../../components/listText.ts'
import { scopeLabel, shortScopeLabel } from '../roles/role.ts'
import { isUserChange, userDetailsLabel, type Approval } from './approval.ts'
import type { Outcome } from './useApprovals.ts'

// How the Approvals page words change requests, and what approving or denying them did. No React and no network in
// here.

// "Create role: developer (commit-id)", "Create role: developer (global)", "Grant roles: commit-id for Alice Smith",
// "Create user: Alice Smith (alice)"
export function describe(approval: Approval): string {
  const action = actionLabel(approval.changeRequest.actionType)
  const who = subject(approval)
  if (approval.kind === 'user-account') return `${action}: ${who}`
  if (approval.roleChange) {
    return `${action}: ${approval.roleChange.role.name} (${approval.scopes.map(shortScopeLabel).join(', ')})`
  }
  const places = approval.scopes.map(scopeLabel).join(', ')
  return `${action}: ${places}${who ? ` for ${who}` : ''}`
}

// Who the change is about: the user being created or deleted, or whose repo access changes. null for a change to
// a role itself.
export function subject(approval: Approval): string | null {
  const { changeRequest } = approval
  if (approval.kind === 'user-account') {
    if (approval.user) return displayName(approval.user)
    return userDetailsLabel(approval.details) ?? changeRequest.entityId ?? 'a user'
  }
  if (isUserChange(approval)) return approval.user ? displayName(approval.user) : (changeRequest.entityId ?? 'unknown user')
  return null
}

// 'GRANT_ROLES' -> 'Grant roles'
export function actionLabel(actionType: string): string {
  const words = actionType.toLowerCase().replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// The count when TideCloak gives one; otherwise readyToCommit, never a made-up 0.
export function progress(changeRequest: ChangeRequest): string {
  const { authorizationCount, threshold, authorizers, readyToCommit, blocked, blockedReason } = changeRequest
  if (blocked) return `Waiting for another change${blockedReason ? `: ${blockedReason}` : ''}`
  const names = authorizers?.length ? ` (${authorizers.map(a => a.username).join(', ')})` : ''
  if (authorizationCount !== undefined && threshold !== undefined) return `${authorizationCount} of ${threshold}${names}`
  return readyToCommit ? `Enough approvals${names}` : `Waiting${names}`
}

// "1 change", "3 changes"
export function changeCount(count: number): string {
  return countText(count, { one: 'change', many: 'changes' })
}

// The message above the list after an approve or deny.
export function outcomeText(outcome: Outcome): string {
  switch (outcome.kind) {
    case 'approved': {
      const label = describe(outcome.approval)
      const { committed, approvals, threshold } = outcome.result
      if (committed) return `Approved and applied: ${label}.`
      const count = approvals !== undefined && threshold !== undefined ? ` (${approvals} of ${threshold})` : ''
      return `Your approval is recorded${count}: ${label}. It applies once enough admins have approved.`
    }
    case 'denied':
      return `Denied: ${describe(outcome.approval)}.`
    case 'approved-several':
      return approvedSeveralText(outcome)
    case 'denied-several':
      return deniedSeveralText(outcome)
  }
}

// A group all approved: "Approved and applied: Add 2 repos to role developer." Otherwise each part, e.g. "Approved
// and applied: 2 changes. Your approval is recorded on 1 change; it applies once enough admins have approved.
// 1 change was not approved: its row below says why.", after the group's title if it is one.
function approvedSeveralText({ title, approved, failed }: Extract<Outcome, { kind: 'approved-several' }>): string {
  const applied = approved.filter(({ result }) => result.committed).length
  const recorded = approved.length - applied
  if (title && failed === 0 && recorded === 0) return `Approved and applied: ${title}.`
  if (title && failed === 0 && applied === 0) {
    return `Your approval is recorded: ${title}. It applies once enough admins have approved.`
  }

  const sentences = title ? [`${title}.`] : []
  if (applied > 0) sentences.push(`Approved and applied: ${changeCount(applied)}.`)
  if (recorded > 0) {
    const applies = recorded === 1 ? 'it applies' : 'they apply'
    sentences.push(`Your approval is recorded on ${changeCount(recorded)}; ${applies} once enough admins have approved.`)
  }
  if (failed > 0) sentences.push(notDoneText(failed, 'approved'))
  return sentences.join(' ')
}

// "Denied: Remove 2 repos from role developer.", or, when some weren't, how many were and weren't.
function deniedSeveralText({ title, denied, failed }: Extract<Outcome, { kind: 'denied-several' }>): string {
  if (failed === 0) return `Denied: ${title}.`
  const sentences = [`${title}.`]
  if (denied > 0) sentences.push(`Denied: ${changeCount(denied)}.`)
  sentences.push(notDoneText(failed, 'denied'))
  return sentences.join(' ')
}

function notDoneText(count: number, done: 'approved' | 'denied'): string {
  return count === 1
    ? `1 change was not ${done}: its row below says why.`
    : `${count} changes were not ${done}: their rows below say why.`
}
