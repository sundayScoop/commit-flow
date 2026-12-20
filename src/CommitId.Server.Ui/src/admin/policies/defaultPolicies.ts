import type { NewPolicy } from './policy.ts'

// The policies that come with a role when it is added (see createRepoRoles in
// roles/repoRolesApi.ts), by role name. No React and no network in here.

const DEFAULT_POLICIES: ReadonlyMap<string, NewPolicy> = new Map<string, NewPolicy>([
  // A developer asks to sign a git commit and signs it, with no approval. Release tags aren't covered.
  ['developer', {
    name: 'Default developer policy',
    flow: {
      steps: [
        { id: 'request', kind: 'request', role: 'developer' },
        { id: 'execute', kind: 'execute', role: 'developer' },
        { id: 'action', kind: 'action', action: 'sign-commit' },
      ],
      links: [
        { from: 'request', to: 'execute', input: 'request' },
        { from: 'execute', to: 'action', input: 'execute' },
      ],
    },
  }],
])

/** The policy `role` comes with when it is added to a repo, or null if it comes with none. */
export function defaultPolicyFor(role: string): NewPolicy | null {
  return DEFAULT_POLICIES.get(role) ?? null
}
