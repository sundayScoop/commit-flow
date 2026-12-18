import { encodedPath, type HttpClient, type HttpResponse } from '../httpClient.ts'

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

/**
 * Signs a change request in the Tide enclave (a popup where the admin approves it): takes the base64 request
 * model TideCloak handed out, returns the signed request, base64. Rejects if the admin declines.
 */
export type EnclaveSigner = (changeRequestId: string, requestModel: string) => Promise<string>

/** Where a change request stands after this admin's approval. */
export type ApprovalResult = {
  /** The change has enough approvals and has been applied. */
  committed: boolean
  approvals?: number
  threshold?: number
}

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
 * Approves a change request as the signed-in admin. TideCloak picks the ceremony: with one admin (or without
 * Tide) the first call records the approval; with several it hands back a request to sign, which `sign` takes to
 * the enclave, and the signed request is sent back. Either way, the change applies by itself once enough admins
 * have approved.
 */
export async function approveChangeRequest(admin: HttpClient, id: string, sign: EnclaveSigner): Promise<ApprovalResult> {
  const path = encodedPath`/iga/change-requests/${id}/approve`
  let reply = await admin.post<ApproveReply>(path, {})
  if (reply.mode === 'needs-approval') {
    reply = await admin.post<ApproveReply>(path, { requestModel: await sign(id, reply.requestModel) })
  }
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
