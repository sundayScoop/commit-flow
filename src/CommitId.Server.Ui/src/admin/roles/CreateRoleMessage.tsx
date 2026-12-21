import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { requestOf, type Policy } from '../policies/policy.ts'
import { POLICY_ACTIONS } from '../policies/policyFlow.ts'
import type { NewRoles } from './role.ts'
import type { CreateRolesResult, DefaultPolicyResult } from './rolesApi.ts'
import RoleWritesMessage from './RoleWritesMessage.tsx'

// How adding roles went (RoleWritesMessage), then how adding the name's default policy went. Not WriteOutcomeMessage:
// createRoles reports every outcome as its result (it never throws), several at once.
export default function CreateRoleMessage({ request, result }: { request: NewRoles; result: CreateRolesResult }) {
  return (
    <RoleWritesMessage writes={result.writes}>
      {result.defaultPolicy && <DefaultPolicyMessage roleName={request.name} result={result.defaultPolicy} />}
    </RoleWritesMessage>
  )
}

function DefaultPolicyMessage({ roleName, result }: { roleName: string; result: DefaultPolicyResult }) {
  switch (result.outcome) {
    case 'added':
      return <p className="message" role="status">Added {roleName}'s default policy{actionText(result.policy)}.</p>
    case 'exists':
      return (
        <p className="message" role="status">
          {roleName} already has a policy{actionText(result.policy)}, so it gets no default one.
        </p>
      )
    case 'failed':
      return (
        <ApiErrorMessage error={result.error} action={`add ${roleName}'s default policy`} forbidden="Your account can't create policies." />
      )
  }
}

// e.g. " to sign git commit", for the action the policy is for.
function actionText(policy: Policy): string {
  const request = requestOf(policy.flow)
  return request ? ` to ${POLICY_ACTIONS[request.action].toLowerCase()}` : ''
}
