import type { Page, PageRequest } from '../../../api/paging.ts'
import { policyRequestedBy, requesterOf, requesterTakenMessage, validatePolicyName, type NewPolicy, type Policy } from './policy.ts'
import { findProblems } from './policyFlow.ts'

// PLACEHOLDER: until policies have a server, they are kept in this browser's localStorage, so each browser has its
// own. The functions are shaped like a real API module's (async, paged, refusing what the rules refuse), so moving
// to a server means rewriting this file only: give them the client as their first argument (as reposApi.ts does),
// and pass it in where they are called (RepoPoliciesTab, CreatePolicyPage, addRepoRoles in roles/repoRolesApi.ts).

const STORAGE_KEY = 'commitid.policies'

/** The repo's policies whose name contains `query` (case-insensitive), by name; an empty query lists them all. */
export async function searchPolicies(repoName: string, query: string, { first, max }: PageRequest): Promise<Page<Policy>> {
  const needle = query.toLowerCase()
  const matches = readPolicies()
    .filter(policy => policy.repoName === repoName && policy.name.toLowerCase().includes(needle))
    .sort((a, b) => a.name.localeCompare(b.name))
  return { items: matches.slice(first, first + max), hasMore: matches.length > first + max }
}

/** Why createPolicy refused a policy: its requester requests through another of the repo's policies already. */
export class RequesterTakenError extends Error {
  readonly role: string
  /** The policy the role requests through. */
  readonly policy: Policy

  constructor(role: string, policy: Policy) {
    super(requesterTakenMessage(role, policy))
    this.name = 'RequesterTakenError'
    this.role = role
    this.policy = policy
  }
}

/**
 * Creates a policy in the repo. Rejects one without a name or with an incomplete flow, and with a
 * RequesterTakenError one whose requester has a policy in the repo already.
 */
export async function createPolicy(repoName: string, policy: NewPolicy): Promise<Policy> {
  const name = policy.name.trim()
  const invalid = validatePolicyName(name) ?? findProblems(policy.flow)[0]?.message
  if (invalid) throw new Error(invalid)

  const policies = readPolicies()
  const requester = requesterOf(policy.flow)
  const taken = requester && policyRequestedBy(policies.filter(other => other.repoName === repoName), requester)
  if (taken) throw new RequesterTakenError(requester, taken)

  const created: Policy = { id: crypto.randomUUID(), repoName, name, flow: policy.flow }
  writePolicies([...policies, created])
  return created
}

/** Every repo's policies. */
function readPolicies(): Policy[] {
  const stored = localStorage.getItem(STORAGE_KEY)
  return stored ? (JSON.parse(stored) as Policy[]) : []
}

function writePolicies(policies: readonly Policy[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(policies))
}
