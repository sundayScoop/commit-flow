import {
  addTriggerFlow,
  getTriggerFlows,
  getTriggerFlowById,
  putTriggerFlowData,
  type StoredTriggerFlow,
  type StoredTriggerFlowAction,
} from '../../api/commitflow/triggerFlows.ts'
import { HttpError, type HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import {
  appliesInRepo,
  compareTriggerFlows,
  requestActionOf,
  requestOf,
  type NewTriggerFlow,
  type TriggerFlow,
  type TriggerRole,
} from './triggerFlow.ts'
import { findProblems, type Flow, type RequestAction } from './flow.ts'

// Finding and saving trigger flows. The server returns them all, so they are searched and paged here. It keeps the
// steps, links and connected roles as JSON (FlowData), beside the name and action.

/** What the server keeps as JSON. Must match PolicyFlow in CommitFlow.Core, which reads it. */
type FlowData = Flow & { triggerRoles: readonly TriggerRole[] }

const STORED_ACTIONS: Record<RequestAction, StoredTriggerFlowAction> = {
  both: 'Both',
  'sign-commit': 'GitCommit',
  'sign-release-tag': 'ReleaseTag',
}

/** Searches every trigger flow, by name. */
export async function searchTriggerFlows(server: HttpClient, query: string, page: PageRequest): Promise<Page<TriggerFlow>> {
  const needle = query.toLowerCase()
  const matches = (await listTriggerFlows(server, page.signal))
    .filter(({ name }) => name.toLowerCase().includes(needle))
  return pageOf(matches, page)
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

/** Creates a trigger flow, if its flow is complete. */
export async function createTriggerFlow(
  server: HttpClient,
  { name, flow, triggerRoles }: NewTriggerFlow,
): Promise<TriggerFlowSaved> {
  checkComplete(flow)
  const action = requestActionOf(flow)
  if (!action) throw new Error('A trigger flow needs a request.')

  const { changeRequestId } = await addTriggerFlow(server, {
    name,
    action: STORED_ACTIONS[action],
    data: flowData(flow, triggerRoles),
  })
  return { changeRequestId }
}

/** Saves a trigger flow's changed diagram and roles, if its flow is complete. The server's name and action don't change. */
export async function updateTriggerFlow(
  server: HttpClient,
  { id, flow, triggerRoles }: Pick<TriggerFlow, 'id' | 'flow' | 'triggerRoles'>,
): Promise<TriggerFlowSaved> {
  checkComplete(flow)
  await putTriggerFlowData(server, id, flowData(flow, triggerRoles))
  return { changeRequestId: null }
}

function checkComplete(flow: Flow) {
  const incomplete = findProblems(flow)[0]?.message
  if (incomplete) throw new Error(incomplete)
}

function triggerFlowFrom({ id, name, data, status }: StoredTriggerFlow): TriggerFlow {
  const { triggerRoles, ...flow } = JSON.parse(data) as FlowData
  return { id, name, flow, triggerRoles, pending: status === 'Pending' }
}

function flowData(flow: Flow, triggerRoles: readonly TriggerRole[]): string {
  return JSON.stringify({ ...flow, triggerRoles } satisfies FlowData)
}
