import { automaticRoleDescription, repoNamesIn, type ExistingRole, type Role } from './role.ts'
import type { RoleRepoChanges } from './rolesApi.ts'

// The Edit Role page's rules, apart from the view. No React and no network in here.

/** What saving changes: the repos to add the role to, and the realm roles to delete. */
export type RepoChanges = Pick<RoleRepoChanges, 'add' | 'remove'>

/** The repositories a role is in now: what the page's picker starts with. */
export function reposOf(roles: readonly Role[]): string[] {
  return repoNamesIn(roles.map(role => role.scope))
}

/** What saving would change, from the role's realm roles as they are to the repositories picked. */
export function repoChanges(current: readonly Role[], picked: readonly string[]): RepoChanges {
  const now = reposOf(current)
  return {
    add: picked.filter(repoName => !now.includes(repoName)),
    remove: current.filter(role => role.scope.kind === 'repo' && !picked.includes(role.scope.repoName)),
  }
}

export function hasChanges({ add, remove }: RepoChanges): boolean {
  return add.length > 0 || remove.length > 0
}

/** Why the picks can't be saved, or null. */
export function validatePicks(picked: readonly string[]): string | null {
  return picked.length > 0 ? null : 'Pick at least one repository, or delete the role.'
}

/** The description written for the role, or '' if it only has automatic ones. */
export function sharedDescription(roles: readonly ExistingRole[]): string {
  const written = roles.find(role => role.description && role.description !== automaticRoleDescription(role.name, role.scope))
  return written?.description ?? ''
}

/** Turns the page's changes into what changeRoleRepos needs. */
export function toRoleRepoChanges(name: string, current: readonly ExistingRole[], changes: RepoChanges): RoleRepoChanges {
  return { name, description: sharedDescription(current), guid: current[0].guid, ...changes }
}
