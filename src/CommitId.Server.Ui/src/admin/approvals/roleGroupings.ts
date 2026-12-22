import { countText } from '../../components/listText.ts'
import { roleKeyText } from '../roles/role.ts'
import { scopesOf, type Approval, type RoleChange } from './approval.ts'
import type { ApprovalGrouping } from './groupApprovals.ts'

// Groupings for role changes, which are filed as one request per repository.

/** A role being added to repositories. */
export const roleAdditions: ApprovalGrouping = {
  id: 'role-additions',
  groupOf: approval => {
    const change = roleChangeOf(approval)
    return change?.action === 'create' ? change.guid : null
  },
  title: members => {
    const change = roleChangeOf(members[0])
    const name = change?.role.name ?? ''
    return change?.roleExists ? `Add ${repoCount(members)} to role ${name}` : `Create role ${name}`
  },
}

/** A role being removed from repositories. */
export const roleRemovals: ApprovalGrouping = {
  id: 'role-removals',
  groupOf: approval => {
    const change = roleChangeOf(approval)
    return change?.action === 'delete' ? roleKeyText(change.role) : null
  },
  title: members => `Remove ${repoCount(members)} from role ${roleChangeOf(members[0])?.role.name ?? ''}`,
}

function roleChangeOf(approval: Approval): RoleChange | null {
  return approval.kind === 'role' ? approval.roleChange : null
}

// "1 repo", "3 repos": the repositories the requests are about, each once.
function repoCount(members: readonly Approval[]): string {
  return countText(scopesOf(members).length, { one: 'repo', many: 'repos' })
}
