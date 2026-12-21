import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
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
      return <p className="message" role="status">Added {roleName}'s default policy, "{result.policy.name}".</p>
    case 'exists':
      return (
        <p className="message" role="status">
          {roleName} already requests through the policy "{result.policy.name}", so it gets no default policy.
        </p>
      )
    case 'failed':
      return (
        <ApiErrorMessage error={result.error} action={`add ${roleName}'s default policy`} forbidden="Your account can't create policies." />
      )
  }
}
