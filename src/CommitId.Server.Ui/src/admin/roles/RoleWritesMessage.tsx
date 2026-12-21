import type { ReactNode } from 'react'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { listText } from '../../components/listText.ts'
import GoToApprovalsLink from '../shared/GoToApprovalsLink.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { roleLabel } from './role.ts'
import type { RoleWrite } from './rolesApi.ts'

type RoleWritesMessageProps = {
  writes: readonly RoleWrite[]
  /** More lines, after the writes' own and before the Approvals link, e.g. how a default policy went. */
  children?: ReactNode
}

type FailedRoleWrite = Extract<RoleWrite, { outcome: 'failed' }>

// How creating and deleting roles went: a line for each kind of outcome, naming its roles ("Added developer (a) and
// developer (b).", "Deleting developer (c) is waiting for approval.", ...). Once anything was changed or sent for
// approval, the way to the Approvals page ends it.
export default function RoleWritesMessage({ writes, children }: RoleWritesMessageProps) {
  // The roles whose write was `action` and ended in `outcome`, as messages name them: "developer (a)".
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
      {children}
      {changed && <GoToApprovalsLink />}
    </div>
  )
}

// The writes of one kind that failed, reported through the first one's error: they come from the same kind of request.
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
