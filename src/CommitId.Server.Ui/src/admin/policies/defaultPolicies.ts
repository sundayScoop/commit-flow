import type { Role } from '../roles/role.ts'
import type { NewPolicy } from './policy.ts'

// The policies that come with a role when it is added to a repo, or made global (see createRole in
// roles/rolesApi.ts), by role name. No React and no network in here.

type RolePlace = Pick<Role, 'name' | 'scope'>

const DEFAULT_POLICIES: ReadonlyMap<string, (role: RolePlace) => NewPolicy> = new Map([
  // A developer asks to sign a git commit, and it is signed with no approval. Release tags aren't covered.
  ['developer', ({ name, scope }: RolePlace): NewPolicy => ({
    flow: {
      steps: [
        { id: 'request', kind: 'request', role: name, scope, action: 'sign-commit' },
        { id: 'execute', kind: 'execute' },
      ],
      links: [{ from: 'request', to: 'execute', input: 'request' }],
    },
  })],
])

/** The policy `role` comes with where it is added, or null if it comes with none. */
export function defaultPolicyFor(role: RolePlace): NewPolicy | null {
  return DEFAULT_POLICIES.get(role.name)?.(role) ?? null
}
