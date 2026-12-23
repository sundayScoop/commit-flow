import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { listText } from '../../components/listText.ts'
import { roleLabel } from './role.ts'
import type { DefaultTriggerFlowResult, RoleWrite } from './rolesApi.ts'

// Says how adding new roles' default trigger flows went.
export default function DefaultTriggerFlowsMessage({ writes }: { writes: readonly RoleWrite[] }) {
  const rolesWith = (outcome: DefaultTriggerFlowResult['outcome']) =>
    writes.filter(({ defaultTriggerFlow }) => defaultTriggerFlow?.outcome === outcome).map(({ role }) => roleLabel(role))
  const added = rolesWith('added')
  const existing = rolesWith('exists')
  const failed = rolesWith('failed')
  const failure = writes.map(({ defaultTriggerFlow }) => defaultTriggerFlow).find(result => result?.outcome === 'failed')

  return (
    <>
      {added.length > 0 && <p className="message" role="status">Added the default trigger flow for {listText(added)}.</p>}
      {existing.length > 0 && (
        <p className="message" role="status">
          {listText(existing)} already {existing.length === 1 ? 'has' : 'have'} a trigger flow, so no default one was added.
        </p>
      )}
      {failure && (
        <ApiErrorMessage
          error={failure.error}
          action={`add the default trigger flow for ${listText(failed)}`}
          forbidden="Your account can't create trigger flows."
        />
      )}
    </>
  )
}
