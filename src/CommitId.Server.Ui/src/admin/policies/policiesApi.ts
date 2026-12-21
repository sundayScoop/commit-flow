import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import {
  comparePolicies,
  policyFor,
  requestOf,
  requestTakenMessage,
  type NewPolicy,
  type Policy,
  type PolicyRequest,
} from './policy.ts'
import { findProblems } from './policyFlow.ts'

// PLACEHOLDER: until policies have a server, they are kept in this browser's localStorage, so each browser has its
// own. The functions are shaped like a real API module's (async, paged, refusing what the rules refuse), so moving
// to a server means rewriting this file only: give them the client as their first argument (as reposApi.ts does),
// and pass it in where they are called (PolicyList, usePolicies, the policy editor's pages, createRoles in
// roles/rolesApi.ts).

const STORAGE_KEY = 'commitid.policies'

/**
 * The policies whose request's role name contains `query` (case-insensitive), by role then action (comparePolicies);
 * an empty query lists them all.
 */
export async function searchPolicies(query: string, page: PageRequest): Promise<Page<Policy>> {
  const needle = query.toLowerCase()
  const matches = readPolicies()
    .filter(policy => requestOf(policy.flow)?.role.toLowerCase().includes(needle))
    .sort(comparePolicies)
  return pageOf(matches, page)
}

/** Why createPolicy refused a policy: its request (that role asking for that action) has a policy already. */
export class RequestTakenError extends Error {
  readonly request: PolicyRequest
  /** The policy the role asks for that action through. */
  readonly policy: Policy

  constructor(request: PolicyRequest, policy: Policy) {
    super(requestTakenMessage(request))
    this.name = 'RequestTakenError'
    this.request = request
    this.policy = policy
  }
}

/** Every policy, by role then action (comparePolicies). */
export async function listPolicies(): Promise<Policy[]> {
  return readPolicies().sort(comparePolicies)
}

/** The policy with this id; null if there is none (deleted, or never saved in this browser). */
export async function getPolicy(id: string): Promise<Policy | null> {
  return readPolicies().find(policy => policy.id === id) ?? null
}

/**
 * Creates a policy. Rejects one with an incomplete flow, and with a RequestTakenError one whose request (its role
 * asking for its action) has a policy already.
 */
export async function createPolicy(policy: NewPolicy): Promise<Policy> {
  const policies = readPolicies()
  const created: Policy = { id: crypto.randomUUID(), ...checked(policy, policies) }
  writePolicies([...policies, created])
  return created
}

/**
 * Replaces a policy's flow with this one. Rejects what createPolicy rejects (its request may be the one it had, but
 * no other policy's), and a policy that's no longer there.
 */
export async function updatePolicy({ id, ...policy }: Policy): Promise<Policy> {
  const policies = readPolicies()
  if (!policies.some(existing => existing.id === id)) throw new Error('That policy is no longer there.')
  const updated: Policy = { id, ...checked(policy, policies.filter(other => other.id !== id)) }
  writePolicies(policies.map(existing => (existing.id === id ? updated : existing)))
  return updated
}

// The policy to save; throws if its flow is incomplete, or its request is one of `others`' already.
function checked({ flow }: NewPolicy, others: readonly Policy[]): NewPolicy {
  const incomplete = findProblems(flow)[0]?.message
  if (incomplete) throw new Error(incomplete)

  const request = requestOf(flow)
  const taken = request && policyFor(others, request)
  if (taken) throw new RequestTakenError(request, taken)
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
