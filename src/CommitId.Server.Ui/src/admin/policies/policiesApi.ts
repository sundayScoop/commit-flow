import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import {
  appliesInRepo,
  comparePolicies,
  policyFor,
  requestOf,
  requestTakenMessage,
  type NewPolicy,
  type Policy,
  type PolicyRequest,
} from './policy.ts'
import { findProblems } from './policyFlow.ts'

// PLACEHOLDER: policies are kept in this browser's localStorage until they have a server. The functions are shaped
// like a real API module's, so moving to a server should mostly mean rewriting this file.

const STORAGE_KEY = 'commitid.role-policies'

/** Searches the policies that apply in a repo, by role name. */
export async function searchRepoPolicies(repoName: string, query: string, page: PageRequest): Promise<Page<Policy>> {
  const needle = query.toLowerCase()
  const matches = readPolicies()
    .filter(policy => appliesInRepo(policy, repoName))
    .filter(policy => requestOf(policy.flow)?.role.toLowerCase().includes(needle))
    .sort(comparePolicies)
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
export async function listPolicies(): Promise<Policy[]> {
  return readPolicies().sort(comparePolicies)
}

/** The policy with this id; null if there is none (deleted, or never saved in this browser). */
export async function getPolicy(id: string): Promise<Policy | null> {
  return readPolicies().find(policy => policy.id === id) ?? null
}

/** Creates a policy, if its flow is complete and its request has none yet. */
export async function createPolicy(policy: NewPolicy): Promise<Policy> {
  const policies = readPolicies()
  const created: Policy = { id: crypto.randomUUID(), ...checked(policy, policies) }
  writePolicies([...policies, created])
  return created
}

/** Replaces a policy's flow, under the same rules as creating one. */
export async function updatePolicy({ id, ...policy }: Policy): Promise<Policy> {
  const policies = readPolicies()
  if (!policies.some(existing => existing.id === id)) throw new Error('That policy is no longer there.')
  const updated: Policy = { id, ...checked(policy, policies.filter(other => other.id !== id)) }
  writePolicies(policies.map(existing => (existing.id === id ? updated : existing)))
  return updated
}

// The policy to save; throws if it breaks a rule.
function checked({ flow }: NewPolicy, others: readonly Policy[]): NewPolicy {
  const incomplete = findProblems(flow)[0]?.message
  if (incomplete) throw new Error(incomplete)

  const request = requestOf(flow)
  if (request && policyFor(others, request)) throw new RequestTakenError(request)
  return { flow }
}

/** Every policy. */
function readPolicies(): Policy[] {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as Policy[]) : []
}

function writePolicies(policies: readonly Policy[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(policies))
}
