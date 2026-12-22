import { encodedPath, HttpError, type HttpClient } from '../httpClient.ts'
import type { TideCloakUser } from './users.ts'

// Linking users to Tide accounts, which they need before they can sign in with Tide. With governance on, a link
// shows only once it's approved.

/** What a user needs before TideCloak will make them an invite link. */
export const TIDE_INVITABLE_ATTRIBUTES: Readonly<Record<string, string[]>> = { tideInvitable: ['true'] }

/** How long an invite link works: 12 hours, TideCloak's default. */
export const INVITE_LIFESPAN_SECONDS = 12 * 60 * 60

/** Has the user linked a Tide account? Needs the full representation. */
export function isTideLinked(user: TideCloakUser): boolean {
  return Boolean(user.attributes?.tideUserKey?.[0])
}

/** A link for a user to link their Tide account. Anyone holding it can use it. */
export type TideInvite = {
  url: string
  expiresAt: Date
}

/** The user's creation is still waiting for approval, so there is no user yet to invite. */
export class UserNotCommittedError extends Error {
  constructor() {
    super('This user is waiting for approval, so no invite link can be made for them yet.')
    this.name = 'UserNotCommittedError'
  }
}

/** Where an invite link sends the user once they've linked their account. */
export type InviteReturn = {
  /** The client (app) to send them to: its client id, e.g. tidecloak.json's "resource". */
  clientId: string
  /** The page to land on. It must be one of the client's valid redirect URIs. */
  redirectUri: string
}

export type CreateTideInviteOptions = {
  /** Left out, the user stays on TideCloak's own page after linking. */
  returnTo?: InviteReturn
  signal?: AbortSignal
}

/** Makes a new invite link. Earlier ones keep working until they expire. */
export async function createTideInvite(
  admin: HttpClient,
  userId: string,
  { returnTo, signal }: CreateTideInviteOptions = {},
): Promise<TideInvite> {
  if (!(await isUserCommitted(admin, userId, signal))) throw new UserNotCommittedError()

  const url = await admin.post<unknown>('/tideAdminResources/get-required-action-link', ['link-tide-account-action'], {
    // TideCloak silently ignores the camelCase spellings.
    query: {
      userId,
      lifespan: INVITE_LIFESPAN_SECONDS,
      client_id: returnTo?.clientId,
      redirect_uri: returnTo?.redirectUri,
    },
    signal,
  })
  if (typeof url !== 'string' || !url.trim()) throw new Error('TideCloak sent back no invite link.')
  return { url: url.trim(), expiresAt: new Date(Date.now() + INVITE_LIFESPAN_SECONDS * 1000) }
}

// Has the user's creation been approved? Assumes so if the server has no such check.
async function isUserCommitted(admin: HttpClient, userId: string, signal?: AbortSignal): Promise<boolean> {
  try {
    const reply = await admin.get<{ committed?: boolean } | undefined>(
      encodedPath`/tideAdminResources/users/${userId}/committed`,
      { signal },
    )
    return reply?.committed !== false
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return true
    throw error
  }
}
