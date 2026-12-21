import type { NewPolicy } from './policy.ts'

// The policies that come with a role when it is added, within a repo or global (see createRoles in
// roles/rolesApi.ts), by role name. No React and no network in here.

const DEFAULT_POLICIES: ReadonlyMap<string, NewPolicy> = new Map<string, NewPolicy>([
  // A developer asks to sign a git commit and signs it, with no approval. Release tags aren't covered.
  ['developer', {
    name: 'Default developer policy',
    flow: {
      steps: [
        { id: 'request', kind: 'request', role: 'developer', action: 'sign-commit' },
        { id: 'execute', kind: 'execute', role: 'developer' },
      ],
      links: [{ from: 'request', to: 'execute', input: 'request' }],
    },
  }],
])

/** The policy `role` comes with when it is added, within a repo or global, or null if it comes with none. */
export function defaultPolicyFor(role: string): NewPolicy | null {
  return DEFAULT_POLICIES.get(role) ?? null
}
