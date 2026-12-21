import { encodedPath, HttpError, serverMessage, type HttpClient, type HttpResponse } from '../httpClient.ts'

// With IGA (governance) on, TideCloak doesn't apply a privileged admin write straight away: it records it as a
// change request and answers 202. The change applies only once enough admins have approved it, so a read just
// after the write doesn't show it yet. Without IGA the write applies at once (2xx).
//
// Approving and denying here must go from the admin's browser with the admin's own token (this client), never
// through a server of ours: TideCloak credits each approval to whoever sent the request, and counts each sender
// once, so approvals relayed by one service account would all count as a single vote.

/** What became of an admin write that succeeded. */
export type WriteOutcome = 'applied' | 'pending-approval'

export function writeOutcome(response: HttpResponse<unknown>): WriteOutcome {
  return response.status === 202 ? 'pending-approval' : 'applied'
}

/**
 * Did TideCloak refuse the write because a change request it would clash with is still waiting for approval? It
 * answers 409 PENDING_CHANGE_REQUEST_CONFLICT, e.g. when a user is given a role while another role for that user
 * awaits approval. The write can go ahead once that request has been approved or denied.
 */
export function isBlockedByPendingChangeRequest(error: unknown): boolean {
  return error instanceof HttpError && error.status === 409 && serverMessage(error.body)?.trim() === 'PENDING_CHANGE_REQUEST_CONFLICT'
}

/** APPROVED means approved and applied, not "ready to apply". CANCELLED comes from switching IGA off. */
export type ChangeRequestStatus = 'PENDING' | 'APPROVED' | 'DENIED' | 'CANCELLED'

/** The fields of a TideCloak change request this app reads. */
export type ChangeRequest = {
  id: string
  /** What kind of thing it changes: 'USER', 'ROLE', 'CLIENT', ... */
  entityType: string
  /** Which one, when it exists already. */
  entityId?: string
  /** What it does, e.g. 'CREATE_ROLE' or 'GRANT_ROLES'. Always a specific action, never a bare 'CREATE'. */
  actionType: string
  status: ChangeRequestStatus
  requestedBy?: string
  createdAt?: string | number
  /** The change itself, replayed when it applies. Its shape depends on actionType and isn't documented. */
  rows?: unknown
  /** Approvals so far. When absent, go by readyToCommit: never take a missing count as 0. */
  authorizationCount?: number
  authorizers?: { username: string; timestamp?: string | number }[]
  /** Approvals needed. */
  threshold?: number
  /** Enough approvals, and nothing it depends on is still pending. */
  readyToCommit?: boolean
  /** Waiting for another change request (dependsOn) to apply first. */
  blocked?: boolean
  blockedReason?: string
}

/** A change request TideCloak wants signed in the Tide enclave before it records this admin's approval. */
export type UnsignedApproval = {
  changeRequestId: string
  /** As TideCloak handed it out, base64. */
  requestModel: string
}

/**
 * Signs change requests in the Tide enclave: one window, where the admin reviews and signs each of them. Returns
 * the signed requests (base64) by change request id; one the admin didn't sign is missing. Rejects if the window
 * itself fails.
 */
export type EnclaveSigner = (approvals: UnsignedApproval[]) => Promise<ReadonlyMap<string, string>>

/** The admin didn't sign the change request in the Tide window: they declined it or closed the window. */
export class EnclaveDeclinedError extends Error {
  constructor() {
    super('The approval was declined in the Tide window.')
    this.name = 'EnclaveDeclinedError'
  }
}

/** Where a change request stands after this admin's approval. */
export type ApprovalResult = {
  /** The change has enough approvals and has been applied. */
  committed: boolean
  approvals?: number
  threshold?: number
}

/** How approving one of several change requests went: its result, or why it wasn't approved. */
export type ApprovalAttempt =
  | { changeRequestId: string; result: ApprovalResult }
  | { changeRequestId: string; error: unknown }

/** The change request is no longer pending (approved, denied or cancelled meanwhile), so it was left alone. */
export class ChangeRequestNotPendingError extends Error {
  readonly status: ChangeRequestStatus

  constructor(status: ChangeRequestStatus) {
    super(`This change request is no longer pending (it is ${status.toLowerCase()}).`)
    this.name = 'ChangeRequestNotPendingError'
    this.status = status
  }
}

/** Every change request waiting for approval, of every kind: TideCloak can only filter them by status. */
export async function listPendingChangeRequests(admin: HttpClient, signal?: AbortSignal): Promise<ChangeRequest[]> {
  const list = await admin.get<ChangeRequest[] | undefined>('/iga/change-requests', { query: { status: 'PENDING' }, signal })
  return Array.isArray(list) ? list : []
}

export function getChangeRequest(admin: HttpClient, id: string, signal?: AbortSignal): Promise<ChangeRequest> {
  return admin.get<ChangeRequest>(encodedPath`/iga/change-requests/${id}`, { signal })
}

// TideCloak's reply to /approve. 'recorded': the approval is in. 'needs-approval': the realm has several admins,
// so the approval has to be signed in the enclave first and sent again.
type ApproveReply =
  | { mode: 'recorded'; committed?: boolean; authCount?: number; threshold?: number }
  | { mode: 'needs-approval'; requestModel: string }

/**
 * Approves a change request as the signed-in admin: approveChangeRequests() for one. Rejects with the reason it
 * wasn't approved, e.g. EnclaveDeclinedError.
 */
export async function approveChangeRequest(admin: HttpClient, id: string, sign: EnclaveSigner): Promise<ApprovalResult> {
  const [attempt] = await approveChangeRequests(admin, [id], sign)
  if ('error' in attempt) throw attempt.error
  return attempt.result
}

/**
 * Approves change requests as the signed-in admin, one after another in the order given: pass them oldest first,
 * so one that depends on another comes after it. TideCloak picks the ceremony for each. With one admin (or without
 * Tide) the first call records the approval. With several it hands back a request to sign: those are all signed
 * in one Tide window (`sign`), then each is sent back. Either way a change applies by itself once enough admins
 * have approved it.
 *
 * Never rejects: each request gets its own result or error, in the order given, and one failing doesn't stop
 * the rest.
 */
export async function approveChangeRequests(
  admin: HttpClient,
  ids: readonly string[],
  sign: EnclaveSigner,
): Promise<ApprovalAttempt[]> {
  const attempts = new Map<string, ApprovalAttempt>()
  const toSign: UnsignedApproval[] = []

  for (const id of ids) {
    try {
      const reply = await admin.post<ApproveReply>(approvePath(id), {})
      if (reply.mode === 'needs-approval') toSign.push({ changeRequestId: id, requestModel: reply.requestModel })
      else attempts.set(id, { changeRequestId: id, result: recordedResult(reply) })
    } catch (error) {
      attempts.set(id, { changeRequestId: id, error })
    }
  }

  for (const attempt of await sendSigned(admin, toSign, sign)) attempts.set(attempt.changeRequestId, attempt)
  return ids.flatMap(id => attempts.get(id) ?? [])
}

// The second half of approving with several admins: has the admin sign these in one Tide window, then sends each
// signed request back.
async function sendSigned(admin: HttpClient, toSign: UnsignedApproval[], sign: EnclaveSigner): Promise<ApprovalAttempt[]> {
  if (toSign.length === 0) return []

  let signed: ReadonlyMap<string, string>
  try {
    signed = await sign(toSign)
  } catch (error) {
    return toSign.map(({ changeRequestId }) => ({ changeRequestId, error }))
  }

  const attempts: ApprovalAttempt[] = []
  for (const { changeRequestId } of toSign) {
    const requestModel = signed.get(changeRequestId)
    try {
      if (requestModel === undefined) throw new EnclaveDeclinedError()
      const reply = await admin.post<ApproveReply>(approvePath(changeRequestId), { requestModel })
      attempts.push({ changeRequestId, result: recordedResult(reply) })
    } catch (error) {
      attempts.push({ changeRequestId, error })
    }
  }
  return attempts
}

function approvePath(id: string): string {
  return encodedPath`/iga/change-requests/${id}/approve`
}

function recordedResult(reply: ApproveReply): ApprovalResult {
  if (reply.mode !== 'recorded') throw new Error(`TideCloak did not record the approval (reply mode "${reply.mode}").`)
  return { committed: reply.committed === true, approvals: reply.authCount, threshold: reply.threshold }
}

/**
 * Denies a change request that is still pending. TideCloak's deny doesn't check: denying one that has already
 * applied only relabels it DENIED, without undoing the change. So this reads it first and refuses
 * (ChangeRequestNotPendingError) unless it is PENDING.
 */
export async function denyChangeRequest(admin: HttpClient, id: string, reason?: string): Promise<void> {
  const current = await getChangeRequest(admin, id)
  if (current.status !== 'PENDING') throw new ChangeRequestNotPendingError(current.status)
  await admin.post(encodedPath`/iga/change-requests/${id}/deny`, reason ? { reason } : undefined)
}
