import {
  addTriggerFlow,
  getTriggerFlows,
  getTriggerFlowById,
  putTriggerFlowData,
  type StoredTriggerFlow,
  type StoredTriggerFlowAction,
} from '../../api/commitid/triggerFlows.ts'
import { HttpError, type HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import { roleRealmName } from '../roles/role.ts'
import {
  appliesInRepo,
  compareTriggerFlows,
  requestOf,
  requestTakenMessage,
  type NewTriggerFlow,
  type TriggerFlow,
  type TriggerFlowRequest,
} from './triggerFlow.ts'
import { findProblems, type TriggerFlowAction, type Flow } from './flow.ts'

// Finding and saving trigger flows. The server returns them all, so they are searched and paged here. It keeps the
// steps and links as JSON, beside the realm role and action of the request.

const STORED_ACTIONS: Record<TriggerFlowAction, StoredTriggerFlowAction> = {
  'sign-commit': 'GitCommit',
  'sign-release-tag': 'ReleaseTag',
}

/** Searches the trigger flows that apply in a repo, by role name. */
export async function searchRepoTriggerFlows(
  server: HttpClient,
  repoName: string,
  query: string,
  page: PageRequest,
): Promise<Page<TriggerFlow>> {
  const needle = query.toLowerCase()
  const matches = (await listTriggerFlows(server, page.signal))
    .filter(triggerFlow => appliesInRepo(triggerFlow, repoName))
    .filter(triggerFlow => requestOf(triggerFlow.flow)?.role.toLowerCase().includes(needle))
  return pageOf(matches, page)
}

/** Thrown when a request has a trigger flow already. */
export class RequestTakenError extends Error {
  constructor(request: TriggerFlowRequest) {
    super(requestTakenMessage(request))
    this.name = 'RequestTakenError'
  }
}

/** Every trigger flow, in compareTriggerFlows' order. */
export async function listTriggerFlows(server: HttpClient, signal?: AbortSignal): Promise<TriggerFlow[]> {
  return (await getTriggerFlows(server, signal)).map(triggerFlowFrom).sort(compareTriggerFlows)
}

/** The trigger flow with this id, as the Edit Trigger Flow page's URL has it; null if there is none. */
export async function getTriggerFlow(server: HttpClient, id: string, signal?: AbortSignal): Promise<TriggerFlow | null> {
  if (!/^\d+$/.test(id)) return null
  try {
    return triggerFlowFrom(await getTriggerFlowById(server, Number(id), signal))
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null
    throw error
  }
}

/** How saving a trigger flow went: the id of the change request to approve it, or null if there is none. */
export type TriggerFlowSaved = { changeRequestId: string | null }

/** Creates a trigger flow, if its flow is complete and its request has none yet. */
export async function createTriggerFlow(server: HttpClient, { flow }: NewTriggerFlow): Promise<TriggerFlowSaved> {
  checkComplete(flow)
  const request = requestOf(flow)
  if (!request) throw new Error('A trigger flow needs a request.')

  try {
    const { changeRequestId } = await addTriggerFlow(server, {
      roleOwner: roleRealmName(request.role, request.scope),
      action: STORED_ACTIONS[request.action],
      data: JSON.stringify(flow),
    })
    return { changeRequestId }
  } catch (error) {
    if (error instanceof HttpError && error.status === 409) throw new RequestTakenError(request)
    throw error
  }
}

/** Saves a trigger flow's changed diagram, if it's complete. Its request must stay the same: the trigger flow is for it. */
export async function updateTriggerFlow(server: HttpClient, { id, flow }: Pick<TriggerFlow, 'id' | 'flow'>): Promise<TriggerFlowSaved> {
  checkComplete(flow)
  await putTriggerFlowData(server, id, JSON.stringify(flow))
  return { changeRequestId: null }
}

function checkComplete(flow: Flow) {
  const incomplete = findProblems(flow)[0]?.message
  if (incomplete) throw new Error(incomplete)
}

function triggerFlowFrom({ id, data, status }: StoredTriggerFlow): TriggerFlow {
  return { id, flow: JSON.parse(data) as Flow, pending: status === 'Pending' }
}
