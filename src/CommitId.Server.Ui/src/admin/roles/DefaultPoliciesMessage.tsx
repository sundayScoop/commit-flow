import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { listText } from '../../components/listText.ts'
import { roleLabel } from './role.ts'
import type { DefaultPolicyResult, RoleWrite } from './rolesApi.ts'

// How adding the default policies of roles just created went, for those that come with one: a line for each kind of
// outcome, naming its roles. Part of RoleWritesMessage.
export default function DefaultPoliciesMessage({ writes }: { writes: readonly RoleWrite[] }) {
  const rolesWith = (outcome: DefaultPolicyResult['outcome']) =>
    writes.filter(({ defaultPolicy }) => defaultPolicy?.outcome === outcome).map(({ role }) => roleLabel(role))
  const added = rolesWith('added')
  const existing = rolesWith('exists')
  const failed = rolesWith('failed')
  const failure = writes.map(({ defaultPolicy }) => defaultPolicy).find(result => result?.outcome === 'failed')

  return (
    <>
      {added.length > 0 && <p className="message" role="status">Added the default policy for {listText(added)}.</p>}
      {existing.length > 0 && (
        <p className="message" role="status">
          {listText(existing)} already {existing.length === 1 ? 'has' : 'have'} a policy, so no default one was added.
        </p>
      )}
      {failure && (
        <ApiErrorMessage
          error={failure.error}
          action={`add the default policy for ${listText(failed)}`}
          forbidden="Your account can't create policies."
        />
      )}
    </>
  )
}
