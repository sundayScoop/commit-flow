import type { HttpClient } from '../api/httpClient.ts'
import {
  approveChangeRequests,
  listPendingChangeRequests,
  type ChangeRequest,
  type EnclaveSigner,
} from '../api/tidecloak/changeRequests.ts'

// The change requests that let CommitFlow.Server connect to TideCloak: a certificate for each of them.

const LABELS: Record<string, string> = {
  REQUEST_REALM_CERT: "TideCloak's certificate, so the Commit Flow server knows it is talking to TideCloak",
  REQUEST_SERVER_CERT: "The Commit Flow server's certificate, so TideCloak knows it is talking to the server",
}

export function serverApprovalLabel(request: ChangeRequest): string {
  return LABELS[request.actionType] ?? request.actionType
}

/** The pending ones, in the order they have to be approved: the server's depends on TideCloak's. */
export async function listServerApprovals(admin: HttpClient, signal?: AbortSignal): Promise<ChangeRequest[]> {
  const order = Object.keys(LABELS)
  return (await listPendingChangeRequests(admin, signal))
    .filter(request => order.includes(request.actionType))
    .sort((a, b) => order.indexOf(a.actionType) - order.indexOf(b.actionType))
}

/** Approves them all, signed in one Tide window. Rejects if any is still pending afterwards. */
export async function approveServer(admin: HttpClient, requests: ChangeRequest[], sign: EnclaveSigner): Promise<void> {
  const attempts = await approveChangeRequests(admin, requests.map(request => request.id), sign)
  const failure = attempts.find(attempt => 'error' in attempt)

  const left = await listServerApprovals(admin)
  if (left.length === 0) return
  // One signed before the request it depends on was applied: approving again applies it, with nothing more to sign.
  const signed = left.filter(request => request.readyToCommit || (request.authorizationCount ?? 0) > 0)
  if (signed.length > 0) await approveChangeRequests(admin, signed.map(request => request.id), sign)

  if ((await listServerApprovals(admin)).length === 0) return
  throw failure && 'error' in failure ? failure.error : new Error('Not every request was approved. Try again.')
}
