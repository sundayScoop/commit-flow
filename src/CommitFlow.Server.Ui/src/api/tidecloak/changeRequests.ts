import { encodedPath, HttpError, serverMessage, type HttpClient, type HttpResponse } from '../httpClient.ts'

// Change requests: with governance (IGA) on, a privileged write is recorded and answered with 202, and applies only
// once enough admins approve it.
//
// Approve and deny only from the admin's own browser session: TideCloak counts each sender once, so approvals
// relayed by a server would all count as a single vote.

/** What became of an admin write that succeeded. */
export type WriteOutcome = 'applied' | 'pending-approval'

export function writeOutcome(response: HttpResponse<unknown>): WriteOutcome {
  return response.status === 202 ? 'pending-approval' : 'applied'
}

/** Was the write refused because it clashes with a change still waiting for approval? */
export function isBlockedByPendingChangeRequest(error: unknown): boolean {
  return error instanceof HttpError && error.status === 409 && serverMessage(error.body)?.trim() === 'PENDING_CHANGE_REQUEST_CONFLICT'
}

/** APPROVED means approved and applied. CANCELLED comes from switching IGA off. */
export type ChangeRequestStatus = 'PENDING' | 'APPROVED' | 'DENIED' | 'CANCELLED'

/** The fields of a TideCloak change request this app reads. */
export type ChangeRequest = {
  id: string
  /** What kind of thing it changes: 'USER', 'ROLE', 'CLIENT', ... */
  entityType: string
  /** Which one, when it exists already. */
  entityId?: string
  /** What it does, e.g. 'CREATE_ROLE'. */
  actionType: string
  status: ChangeRequestStatus
  requestedBy?: string
  createdAt?: string | number
  /** The change itself. Its shape isn't documented. */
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

/** A change request to sign in the Tide enclave before the approval counts. */
export type UnsignedApproval = {
  changeRequestId: string
  /** As TideCloak handed it out, base64. */
  requestModel: string
}

/** Has the admin sign change requests in one Tide window. Any they didn't sign are missing from the result. */
export type EnclaveSigner = (approvals: UnsignedApproval[]) => Promise<ReadonlyMap<string, string>>

/** The admin declined to sign, or closed the window. */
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

/** The change request was settled meanwhile, so it was left alone. */
export class ChangeRequestNotPendingError extends Error {
  readonly status: ChangeRequestStatus

  constructor(status: ChangeRequestStatus) {
    super(`This change request is no longer pending (it is ${status.toLowerCase()}).`)
    this.name = 'ChangeRequestNotPendingError'
    this.status = status
  }
}

/** Every pending change request, of every kind. */
export async function listPendingChangeRequests(admin: HttpClient, signal?: AbortSignal): Promise<ChangeRequest[]> {
  const list = await admin.get<ChangeRequest[] | undefined>('/iga/change-requests', { query: { status: 'PENDING' }, signal })
  return Array.isArray(list) ? list : []
}

export function getChangeRequest(admin: HttpClient, id: string, signal?: AbortSignal): Promise<ChangeRequest> {
  return admin.get<ChangeRequest>(encodedPath`/iga/change-requests/${id}`, { signal })
}

// TideCloak's reply to an approval: recorded, or to be signed in the enclave first.
type ApproveReply =
  | { mode: 'recorded'; committed?: boolean; authCount?: number; threshold?: number }
  | { mode: 'needs-approval'; requestModel: string }

/** Approves one change request. Rejects with the reason if it wasn't approved. */
export async function approveChangeRequest(admin: HttpClient, id: string, sign: EnclaveSigner): Promise<ApprovalResult> {
  const [attempt] = await approveChangeRequests(admin, [id], sign)
  if ('error' in attempt) throw attempt.error
  return attempt.result
}

/**
 * Approves change requests in the order given, so pass them oldest first. Any that need signing are signed together
 * in one Tide window.
 *
 * Never rejects: each request gets its own result or error.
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

// Has the admin sign these, then sends them back.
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
 * Denies a pending change request. Checks that it is still pending first, as TideCloak would relabel an applied one
 * without undoing it.
 */
export async function denyChangeRequest(admin: HttpClient, id: string): Promise<void> {
  const current = await getChangeRequest(admin, id)
  if (current.status !== 'PENDING') throw new ChangeRequestNotPendingError(current.status)
  await admin.post(encodedPath`/iga/change-requests/${id}/deny`)
}
