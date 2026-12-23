import type { Role } from '../roles/role.ts'
import { flowStartingWith, type NewTriggerFlow } from './triggerFlow.ts'

// The trigger flows some roles come with when they are created, by role name.

type RolePlace = Pick<Role, 'name' | 'scope'>

const DEFAULT_TRIGGER_FLOWS: ReadonlyMap<string, (role: RolePlace) => NewTriggerFlow> = new Map([
  // Developers can sign commits without approval.
  ['developer', ({ name, scope }: RolePlace): NewTriggerFlow => ({
    flow: flowStartingWith({ role: name, scope, action: 'sign-commit' }),
  })],
])

/** The trigger flow `role` comes with where it is added, or null if it comes with none. */
export function defaultTriggerFlowFor(role: RolePlace): NewTriggerFlow | null {
  return DEFAULT_TRIGGER_FLOWS.get(role.name)?.(role) ?? null
}
