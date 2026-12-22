import type { Role } from '../roles/role.ts'
import { flowStartingWith, type NewPolicy } from './policy.ts'

// The policies some roles come with when they are created, by role name.

type RolePlace = Pick<Role, 'name' | 'scope'>

const DEFAULT_POLICIES: ReadonlyMap<string, (role: RolePlace) => NewPolicy> = new Map([
  // Developers can sign commits without approval.
  ['developer', ({ name, scope }: RolePlace): NewPolicy => ({
    flow: flowStartingWith({ role: name, scope, action: 'sign-commit' }),
  })],
])

/** The policy `role` comes with where it is added, or null if it comes with none. */
export function defaultPolicyFor(role: RolePlace): NewPolicy | null {
  return DEFAULT_POLICIES.get(role.name)?.(role) ?? null
}
