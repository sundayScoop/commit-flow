import { countText } from '../../components/listText.ts'
import { roleKeyText } from '../roles/role.ts'
import { scopesOf, type Approval, type RoleChange } from './approval.ts'
import type { ApprovalGrouping } from './groupApprovals.ts'

// Groupings of requests that change one of the app's roles (see roles/role.ts). Add Role and Edit Role file one
// request per repository: these show them as one.

/**
 * A role being put in repositories: its new realm roles, by the role's GUID, which each new one's description
 * carries. "Create role developer" for a new role, "Add 2 repos to role developer" for one that exists.
 */
export const roleAdditions: ApprovalGrouping = {
  id: 'role-additions',
  groupOf: approval => {
    const change = roleChangeOf(approval)
    return change?.action === 'create' && change.guid ? change.guid : null
  },
  title: members => {
    const change = roleChangeOf(members[0])
    const name = change?.role.name ?? ''
    return change?.roleExists ? `Add ${repoCount(members)} to role ${name}` : `Create role ${name}`
  },
}

/**
 * A role being taken out of repositories: its realm roles being deleted, by the role's name (and kind: in specific
 * repositories, or global). "Remove 2 repos from role developer".
 */
export const roleRemovals: ApprovalGrouping = {
  id: 'role-removals',
  groupOf: approval => {
    const change = roleChangeOf(approval)
    return change?.action === 'delete' ? roleKeyText(change.role) : null
  },
  title: members => `Remove ${repoCount(members)} from role ${roleChangeOf(members[0])?.role.name ?? ''}`,
}

function roleChangeOf(approval: Approval): RoleChange | null {
  return approval.kind === 'repo' ? approval.roleChange : null
}

// "1 repo", "3 repos": the repositories the requests are about, each once.
function repoCount(members: readonly Approval[]): string {
  return countText(scopesOf(members).length, { one: 'repo', many: 'repos' })
}
