import type { Role } from '../roles/role.ts'
import { flowStartingWith, triggerFlowLabel, type NewTriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'

// The trigger flows some roles come with when they are created, by role name.

type RolePlace = Pick<Role, 'name' | 'scope'>

const DEFAULT_TRIGGER_FLOWS: ReadonlyMap<string, (role: RolePlace) => NewTriggerFlow> = new Map([
  // Developers can sign commits without approval.
  ['developer', ({ name, scope }: RolePlace): NewTriggerFlow => {
    const request: TriggerFlowRequest = { role: name, scope, action: 'sign-commit' }
    return { name: triggerFlowLabel(request), flow: flowStartingWith(request), triggerRoles: [{ role: name, scope }] }
  }],
])

/** The trigger flow `role` comes with where it is added, or null if it comes with none. */
export function defaultTriggerFlowFor(role: RolePlace): NewTriggerFlow | null {
  return DEFAULT_TRIGGER_FLOWS.get(role.name)?.(role) ?? null
}
