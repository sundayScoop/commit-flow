import { encodedPath, type HttpClient } from '../httpClient.ts'

// Policies in CommitId.Server's database. `server` is the client from useHttpClient('').

export type StoredPolicy = {
  id: number
  /** The realm role it belongs to, e.g. "repo::commit-id::developer" or "g-repo::developer". */
  roleOwner: string
  action: StoredPolicyAction
  /** The policy itself, as JSON. The server doesn't read it. */
  data: string
  status: 'Pending' | 'Ready'
  /** The TideCloak id of the user who added it. */
  addedBy: string
}

export type StoredPolicyAction = 'GitCommit' | 'ReleaseTag'

/** The server fills in the rest. */
export type NewStoredPolicy = Pick<StoredPolicy, 'roleOwner' | 'action' | 'data'>

/** The policy added, and the id of the TideCloak change request to approve it; null if it needs no approval. */
export type AddedPolicy = { policy: StoredPolicy; changeRequestId: string | null }

/** Every policy: the server doesn't search or page them. */
export function getPolicies(server: HttpClient, signal?: AbortSignal): Promise<StoredPolicy[]> {
  return server.get<StoredPolicy[]>('/api/policies', { signal })
}

/** One policy. Rejects with a 404 HttpError if there is none. */
export function getPolicyById(server: HttpClient, id: number, signal?: AbortSignal): Promise<StoredPolicy> {
  return server.get<StoredPolicy>(encodedPath`/api/policies/${id}`, { signal })
}

/** Adds a policy. Rejects with a 409 HttpError if the role has one for that action already. */
export function addPolicy(server: HttpClient, policy: NewStoredPolicy): Promise<AddedPolicy> {
  return server.post<AddedPolicy>('/api/policies', policy)
}

/** Replaces a policy's data, which makes it pending. Rejects with a 404 HttpError if there is none. */
export function putPolicyData(server: HttpClient, id: number, data: string): Promise<StoredPolicy> {
  return server.put<StoredPolicy>(encodedPath`/api/policies/${id}`, { data })
}
