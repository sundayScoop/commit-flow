import { encodedPath, type HttpClient } from '../httpClient.ts'

// Trigger Flows in CommitId.Server's database. `server` is the client from useHttpClient('').

export type StoredTriggerFlow = {
  id: number
  /** The realm role it belongs to, e.g. "repo::commit-id::developer" or "g-repo::developer". */
  roleOwner: string
  action: StoredTriggerFlowAction
  /** The trigger flow itself, as JSON. The server doesn't read it. */
  data: string
  status: 'Pending' | 'Ready'
  /** The TideCloak id of the user who added it. */
  addedBy: string
}

export type StoredTriggerFlowAction = 'GitCommit' | 'ReleaseTag'

/** The server fills in the rest. */
export type NewStoredTriggerFlow = Pick<StoredTriggerFlow, 'roleOwner' | 'action' | 'data'>

/** The trigger flow added, and the id of the TideCloak change request to approve it; null if it needs no approval. */
export type AddedTriggerFlow = { triggerFlow: StoredTriggerFlow; changeRequestId: string | null }

/** Every trigger flow: the server doesn't search or page them. */
export function getTriggerFlows(server: HttpClient, signal?: AbortSignal): Promise<StoredTriggerFlow[]> {
  return server.get<StoredTriggerFlow[]>('/api/trigger-flows', { signal })
}

/** One trigger flow. Rejects with a 404 HttpError if there is none. */
export function getTriggerFlowById(server: HttpClient, id: number, signal?: AbortSignal): Promise<StoredTriggerFlow> {
  return server.get<StoredTriggerFlow>(encodedPath`/api/trigger-flows/${id}`, { signal })
}

/** Adds a trigger flow. Rejects with a 409 HttpError if the role has one for that action already. */
export function addTriggerFlow(server: HttpClient, triggerFlow: NewStoredTriggerFlow): Promise<AddedTriggerFlow> {
  return server.post<AddedTriggerFlow>('/api/trigger-flows', triggerFlow)
}

/** Replaces a trigger flow's data, which makes it pending. Rejects with a 404 HttpError if there is none. */
export function putTriggerFlowData(server: HttpClient, id: number, data: string): Promise<StoredTriggerFlow> {
  return server.put<StoredTriggerFlow>(encodedPath`/api/trigger-flows/${id}`, { data })
}
