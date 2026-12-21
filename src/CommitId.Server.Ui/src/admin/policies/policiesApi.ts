import { pageOf, type Page, type PageRequest } from '../../api/paging.ts'
import {
  policyFor,
  requestOf,
  requestTakenMessage,
  validatePolicyName,
  type NewPolicy,
  type Policy,
  type PolicyRequest,
} from './policy.ts'
import { findProblems } from './policyFlow.ts'

// PLACEHOLDER: until policies have a server, they are kept in this browser's localStorage, so each browser has its
// own. The functions are shaped like a real API module's (async, paged, refusing what the rules refuse), so moving
// to a server means rewriting this file only: give them the client as their first argument (as reposApi.ts does),
// and pass it in where they are called (PolicyList, CreatePolicyPage, createRoles in roles/rolesApi.ts).

const STORAGE_KEY = 'commitid.policies'

/** The policies whose name contains `query` (case-insensitive), by name; an empty query lists them all. */
export async function searchPolicies(query: string, page: PageRequest): Promise<Page<Policy>> {
  const needle = query.toLowerCase()
  const matches = readPolicies()
    .filter(policy => policy.name.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name))
  return pageOf(matches, page)
}

/** Why createPolicy refused a policy: its request (that role asking for that action) has a policy already. */
export class RequestTakenError extends Error {
  readonly request: PolicyRequest
  /** The policy the role asks for that action through. */
  readonly policy: Policy

  constructor(request: PolicyRequest, policy: Policy) {
    super(requestTakenMessage(request, policy))
    this.name = 'RequestTakenError'
    this.request = request
    this.policy = policy
  }
}

/**
 * Creates a policy. Rejects one without a name or with an incomplete flow, and with a RequestTakenError one whose
 * request (its role asking for its action) has a policy already.
 */
export async function createPolicy(policy: NewPolicy): Promise<Policy> {
  const name = policy.name.trim()
  const invalid = validatePolicyName(name) ?? findProblems(policy.flow)[0]?.message
  if (invalid) throw new Error(invalid)

  const policies = readPolicies()
  const request = requestOf(policy.flow)
  const taken = request && policyFor(policies, request)
  if (taken) throw new RequestTakenError(request, taken)

  const created: Policy = { id: crypto.randomUUID(), name, flow: policy.flow }
  writePolicies([...policies, created])
  return created
}

/** Every policy. */
function readPolicies(): Policy[] {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as Policy[]) : []
}

function writePolicies(policies: readonly Policy[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(policies))
}
