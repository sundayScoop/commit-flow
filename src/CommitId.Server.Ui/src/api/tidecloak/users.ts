import { encodedPath, type HttpClient } from '../httpClient.ts'
import type { Page, PageRequest } from '../paging.ts'
import { writeOutcome, type WriteOutcome } from './changeRequests.ts'
import { getPage } from './getPage.ts'
import type { RealmRole } from './roles.ts'
import { TIDE_INVITABLE_ATTRIBUTES } from './tideAccounts.ts'

// Users in TideCloak's admin API. Each function takes the admin client from useTideCloakAdmin().
// Reading needs view-users; changing role mappings needs manage-users (both realm-management roles).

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

/** The user's developer email, if set. Needs the full representation: brief ones leave attributes out. */
export function developerEmail(user: TideCloakUser): string | undefined {
  return user.attributes?.developerEmail?.[0]
}

/**
 * Users whose username, first name, last name or email contains `search` (case-insensitive);
 * an empty search lists everyone. Full representations, attributes included (e.g. for isTideLinked).
 */
export function searchUsers(admin: HttpClient, search: string, page: PageRequest): Promise<Page<TideCloakUser>> {
  return getPage<TideCloakUser>(admin, '/users', { search: search || undefined, briefRepresentation: false }, page)
}

/** What this app sets on a user it creates; TideCloak fills in the rest (id, timestamps, ...). */
export type NewTideCloakUser = {
  username: string
  firstName?: string
  lastName?: string
  email?: string
  /**
   * Kept as the custom attribute "developerEmail". The realm's user profile must define that attribute: TideCloak
   * by default ignores ones it doesn't.
   */
  developerEmail?: string
  enabled: boolean
}

/**
 * Creates a user. Needs manage-users. With governance on, the user exists only once the change request is approved.
 * Every user is created ready to be invited to link a Tide account (TIDE_INVITABLE_ATTRIBUTES): without that,
 * TideCloak won't make them an invite link, and they couldn't sign in with Tide.
 */
export async function createUser(admin: HttpClient, { developerEmail, ...user }: NewTideCloakUser): Promise<WriteOutcome> {
  const attributes = { ...TIDE_INVITABLE_ATTRIBUTES, ...(developerEmail && { developerEmail: [developerEmail] }) }
  const body = { ...user, attributes }
  return writeOutcome(await admin.send('POST', '/users', { body }))
}

/**
 * Deletes a user, with their role mappings and sessions. Needs manage-users. With governance on, the user is
 * gone only once the change request is approved.
 */
export async function deleteUser(admin: HttpClient, id: string): Promise<WriteOutcome> {
  return writeOutcome(await admin.send('DELETE', encodedPath`/users/${id}`))
}

/** One user, by id. */
export function getUser(admin: HttpClient, id: string, signal?: AbortSignal): Promise<TideCloakUser> {
  return admin.get<TideCloakUser>(encodedPath`/users/${id}`, { signal })
}

/**
 * Gives a user realm roles. Send each role whole, as getRealmRole returns it (id and name), not just its name.
 * With governance on, the user holds them only once the change request is committed.
 */
export async function grantRealmRoles(admin: HttpClient, userId: string, roles: RealmRole[]): Promise<WriteOutcome> {
  return writeOutcome(await admin.send('POST', encodedPath`/users/${userId}/role-mappings/realm`, { body: roles }))
}

/** The realm roles a user holds directly (not through groups or composite roles). */
export function listUserRealmRoles(admin: HttpClient, userId: string, signal?: AbortSignal): Promise<RealmRole[]> {
  return admin.get<RealmRole[]>(encodedPath`/users/${userId}/role-mappings/realm`, { signal })
}
