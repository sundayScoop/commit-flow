import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { listText } from '../../components/listText.ts'
import GoToApprovalsLink from '../shared/GoToApprovalsLink.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import DefaultTriggerFlowsMessage from './DefaultTriggerFlowsMessage.tsx'
import { roleLabel } from './role.ts'
import type { RoleWrite } from './rolesApi.ts'

type FailedRoleWrite = Extract<RoleWrite, { outcome: 'failed' }>

// Says how creating and deleting roles went, with a link to Approvals if anything changed.
export default function RoleWritesMessage({ writes }: { writes: readonly RoleWrite[] }) {
  // The roles whose write ended this way.
  const rolesWith = (action: RoleWrite['action'], outcome: RoleWrite['outcome']) =>
    writes.filter(write => write.action === action && write.outcome === outcome).map(({ role }) => roleLabel(role))
  const added = rolesWith('create', 'applied')
  const deleted = rolesWith('delete', 'applied')
  const adding = rolesWith('create', 'pending-approval')
  const deleting = rolesWith('delete', 'pending-approval')
  const existing = rolesWith('create', 'exists')
  const changed = writes.some(({ outcome }) => outcome === 'applied' || outcome === 'pending-approval')

  return (
    <div className="message-stack">
      {added.length > 0 && <p className="message" role="status">Added {listText(added)}.</p>}
      {deleted.length > 0 && <p className="message" role="status">Deleted {listText(deleted)}.</p>}
      {adding.length > 0 && (
        <p className="message" role="status"><strong>Adding {listText(adding)} is waiting for approval.</strong></p>
      )}
      {deleting.length > 0 && (
        <p className="message" role="status"><strong>Deleting {listText(deleting)} is waiting for approval.</strong></p>
      )}
      {existing.length > 0 && (
        <p className="message" role="status">{listText(existing)} already {existing.length === 1 ? 'exists' : 'exist'}.</p>
      )}
      <FailedMessage failed={writes.filter((write): write is FailedRoleWrite => write.action === 'create' && write.outcome === 'failed')} />
      <FailedMessage failed={writes.filter((write): write is FailedRoleWrite => write.action === 'delete' && write.outcome === 'failed')} />
      <DefaultTriggerFlowsMessage writes={writes} />
      {changed && <GoToApprovalsLink />}
    </div>
  )
}

// The writes of one kind that failed, explained by the first one's error.
function FailedMessage({ failed }: { failed: FailedRoleWrite[] }) {
  const [first] = failed
  if (!first) return null
  const verb = first.action === 'create' ? 'add' : 'delete'
  return (
    <ApiErrorMessage
      error={first.error}
      action={`${verb} ${listText(failed.map(({ role }) => roleLabel(role)))}`}
      forbidden={missingRoleMessage(`${verb} roles`, 'manage-realm')}
    />
  )
}
