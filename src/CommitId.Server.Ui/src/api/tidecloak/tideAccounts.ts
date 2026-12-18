import { encodedPath, HttpError, type HttpClient } from '../httpClient.ts'
import type { TideCloakUser } from './users.ts'

// Linking TideCloak users to Tide accounts. A user created in TideCloak has no Tide account until they open an
// invite link and link one; only then can they sign in with Tide. Each function takes the admin client from
// useTideCloakAdmin().
//
// With governance on, linking writes the user's tideUserKey attribute through a change request of its own, so a
// user shows as linked only once that is approved.

/**
 * The attributes that let TideCloak make invite links for a user: it refuses ("the 'tideInvitable' attribute is
 * not set to true") for anyone without them. createUser sets them on every user it creates.
 */
export const TIDE_INVITABLE_ATTRIBUTES: Readonly<Record<string, string[]>> = { tideInvitable: ['true'] }

/** How long an invite link works: 12 hours, TideCloak's default. */
export const INVITE_LIFESPAN_SECONDS = 12 * 60 * 60

/** Has the user linked a Tide account? Needs the full representation: brief ones leave attributes out. */
export function isTideLinked(user: TideCloakUser): boolean {
  return Boolean(user.attributes?.tideUserKey?.[0])
}

/** An invite link for a user to link their Tide account. Anyone holding it can link an account to that user. */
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
  /** The page to land on. It must match one of that client's valid redirect URIs, or TideCloak won't go there. */
  redirectUri: string
}

export type CreateTideInviteOptions = {
  /** Left out, the user stays on TideCloak's own page after linking. */
  returnTo?: InviteReturn
  signal?: AbortSignal
}

/** Makes a new invite link for the user. Each call makes a fresh link; earlier ones keep working until they expire. */
export async function createTideInvite(
  admin: HttpClient,
  userId: string,
  { returnTo, signal }: CreateTideInviteOptions = {},
): Promise<TideInvite> {
  if (!(await isUserCommitted(admin, userId, signal))) throw new UserNotCommittedError()

  const url = await admin.post<unknown>('/tideAdminResources/get-required-action-link', ['link-tide-account-action'], {
    // The OIDC spellings, client_id and redirect_uri: TideCloak ignores clientId and redirectUri without a word.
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

// Whether the user's creation has been approved. A server without this check (404) is taken as yes: the link
// request then reports any problem itself.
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
