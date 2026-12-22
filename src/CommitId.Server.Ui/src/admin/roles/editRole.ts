import { automaticRoleDescription, repoNamesIn, type ExistingRole, type Role } from './role.ts'
import type { RoleRepoChanges } from './rolesApi.ts'

// The Edit Role page's rules, apart from the view. No React and no network in here.

/** What saving the page's picks changes: the repositories to put the role in, and its realm roles to delete. */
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

/** Why the picks can't be saved, or null. A role stays in at least one repository: to take it out of all, delete it. */
export function validatePicks(picked: readonly string[]): string | null {
  return picked.length > 0 ? null : 'Pick at least one repository, or delete the role.'
}

/**
 * The role's description as the Add Role page took it, without the GUID: the one written for it, if any of its
 * realm roles has one (they were made together, so they share it); or '' when each has its automatic one.
 * Repositories the role is added to get the same, so '' gives each its own automatic one.
 */
export function sharedDescription(roles: readonly ExistingRole[]): string {
  const written = roles.find(role => role.description && role.description !== automaticRoleDescription(role.name, role.scope))
  return written?.description ?? ''
}

/**
 * What saving asks changeRoleRepos to do: the picks' changes, and what the role's new realm roles are made with (the
 * same description and GUID as the ones it has). `current` has at least one: the role exists.
 */
export function toRoleRepoChanges(name: string, current: readonly ExistingRole[], changes: RepoChanges): RoleRepoChanges {
  return { name, description: sharedDescription(current), guid: current[0].guid, ...changes }
}
