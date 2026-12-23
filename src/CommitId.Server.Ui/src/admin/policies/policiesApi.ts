import {
  addPolicy,
  getPolicies,
  getPolicyById,
  putPolicyData,
  type StoredPolicy,
  type StoredPolicyAction,
} from '../../api/commitid/policies.ts'
import { HttpError, type HttpClient } from '../../api/httpClient.ts'
import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import { roleRealmName } from '../roles/role.ts'
import {
  appliesInRepo,
  comparePolicies,
  requestOf,
  requestTakenMessage,
  type NewPolicy,
  type Policy,
  type PolicyRequest,
} from './policy.ts'
import { findProblems, type PolicyAction, type PolicyFlow } from './policyFlow.ts'

// Finding and saving policies. The server returns them all, so they are searched and paged here. It keeps a policy's
// flow as JSON, beside the realm role and action of the flow's request.

const STORED_ACTIONS: Record<PolicyAction, StoredPolicyAction> = {
  'sign-commit': 'GitCommit',
  'sign-release-tag': 'ReleaseTag',
}

/** Searches the policies that apply in a repo, by role name. */
export async function searchRepoPolicies(
  server: HttpClient,
  repoName: string,
  query: string,
  page: PageRequest,
): Promise<Page<Policy>> {
  const needle = query.toLowerCase()
  const matches = (await listPolicies(server, page.signal))
    .filter(policy => appliesInRepo(policy, repoName))
    .filter(policy => requestOf(policy.flow)?.role.toLowerCase().includes(needle))
  return pageOf(matches, page)
}

/** Thrown when a request has a policy already. */
export class RequestTakenError extends Error {
  constructor(request: PolicyRequest) {
    super(requestTakenMessage(request))
    this.name = 'RequestTakenError'
  }
}

/** Every policy, in comparePolicies' order. */
export async function listPolicies(server: HttpClient, signal?: AbortSignal): Promise<Policy[]> {
  return (await getPolicies(server, signal)).map(policyFrom).sort(comparePolicies)
}

/** The policy with this id, as the Edit Policy page's URL has it; null if there is none. */
export async function getPolicy(server: HttpClient, id: string, signal?: AbortSignal): Promise<Policy | null> {
  if (!/^\d+$/.test(id)) return null
  try {
    return policyFrom(await getPolicyById(server, Number(id), signal))
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null
    throw error
  }
}

/** How saving a policy went: the id of the change request to approve it, or null if there is none. */
export type PolicySaved = { changeRequestId: string | null }

/** Creates a policy, if its flow is complete and its request has none yet. */
export async function createPolicy(server: HttpClient, { flow }: NewPolicy): Promise<PolicySaved> {
  checkComplete(flow)
  const request = requestOf(flow)
  if (!request) throw new Error('A policy needs a request.')

  try {
    const { changeRequestId } = await addPolicy(server, {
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

/** Replaces a policy's flow, if the new one is complete. Its request must stay the same: the policy is for it. */
export async function updatePolicy(server: HttpClient, { id, flow }: Pick<Policy, 'id' | 'flow'>): Promise<PolicySaved> {
  checkComplete(flow)
  await putPolicyData(server, id, JSON.stringify(flow))
  return { changeRequestId: null }
}

function checkComplete(flow: PolicyFlow) {
  const incomplete = findProblems(flow)[0]?.message
  if (incomplete) throw new Error(incomplete)
}

function policyFrom({ id, data, status }: StoredPolicy): Policy {
  return { id, flow: JSON.parse(data) as PolicyFlow, pending: status === 'Pending' }
}
