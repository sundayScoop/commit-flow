import { encodedPath, type HttpClient } from '../httpClient.ts'
import type { Page, PageRequest } from '../paging.ts'
import { writeOutcome, type WriteOutcome } from './changeRequests.ts'
import { getPage } from './getPage.ts'
import type { RealmRole } from './roles.ts'
import { TIDE_INVITABLE_ATTRIBUTES } from './tideAccounts.ts'

// Users in TideCloak's admin API. Reading needs view-users; writing needs manage-users.

/** The fields of TideCloak's UserRepresentation this app reads. */
export type TideCloakUser = {
  id: string
  username: string
  firstName?: string
  lastName?: string
  email?: string
  enabled: boolean
  /** Custom attributes, each a list of values. Left out of brief representations. */
  attributes?: Record<string, string[]>
}

/** "First Last", or the username when the user has no name set. */
export function displayName(user: TideCloakUser): string {
  return [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username
}

/** The user's developer email, if set. Needs the full representation. */
export function developerEmail(user: TideCloakUser): string | undefined {
  return user.attributes?.developerEmail?.[0]
}

/** Searches users by username, name or email; an empty search lists everyone. */
export function searchUsers(admin: HttpClient, search: string, page: PageRequest): Promise<Page<TideCloakUser>> {
  return getPage<TideCloakUser>(admin, '/users', { search: search || undefined, briefRepresentation: false }, page)
}

/** What this app sets on a user it creates; TideCloak fills in the rest (id, timestamps, ...). */
export type NewTideCloakUser = {
  username: string
  firstName?: string
  lastName?: string
  email?: string
  /** Kept as a custom attribute, which the realm's user profile must define or TideCloak ignores it. */
  developerEmail?: string
  enabled: boolean
}

/** Creates a user, ready to be invited to link a Tide account. */
export async function createUser(admin: HttpClient, { developerEmail, ...user }: NewTideCloakUser): Promise<WriteOutcome> {
  const attributes = { ...TIDE_INVITABLE_ATTRIBUTES, ...(developerEmail && { developerEmail: [developerEmail] }) }
  const body = { ...user, attributes }
  return writeOutcome(await admin.send('POST', '/users', { body }))
}

/** Deletes a user, with their roles and sessions. */
export async function deleteUser(admin: HttpClient, id: string): Promise<WriteOutcome> {
  return writeOutcome(await admin.send('DELETE', encodedPath`/users/${id}`))
}

/** One user, by id. */
export function getUser(admin: HttpClient, id: string, signal?: AbortSignal): Promise<TideCloakUser> {
  return admin.get<TideCloakUser>(encodedPath`/users/${id}`, { signal })
}

/** Gives a user realm roles. TideCloak needs each role's id as well as its name. */
export async function grantRealmRoles(admin: HttpClient, userId: string, roles: RealmRole[]): Promise<WriteOutcome> {
  return writeOutcome(await admin.send('POST', encodedPath`/users/${userId}/role-mappings/realm`, { body: roles }))
}

/** The realm roles a user holds directly (not through groups or composite roles). */
export function listUserRealmRoles(admin: HttpClient, userId: string, signal?: AbortSignal): Promise<RealmRole[]> {
  return admin.get<RealmRole[]>(encodedPath`/users/${userId}/role-mappings/realm`, { signal })
}
