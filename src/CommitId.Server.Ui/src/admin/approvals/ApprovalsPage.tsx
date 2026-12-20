import { useId, useState } from 'react'
import { ChangeRequestNotPendingError, type ChangeRequest } from '../../api/tidecloak/changeRequests.ts'
import { EnclaveDeclinedError } from '../../api/tidecloak/useEnclaveSigner.ts'
import { displayName } from '../../api/tidecloak/users.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import LoadingBar from '../../components/LoadingBar.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { isUserChange, userDetailsLabel, type Approval } from './approval.ts'
import { unpackJson } from './unpackJson.ts'
import { useApprovals, type Outcome, type RowState } from './useApprovals.ts'

// The page at /admin-dashboard/approvals, from the side menu: changes waiting for approval, to approve or deny:
// changes to repositories and repo access, and user accounts being created or deleted. Nothing else pending in
// TideCloak is shown here (see approval.ts).
export default function ApprovalsPage() {
  const approvals = useApprovals()
  const { list } = approvals

  return (
    <main className="page">
      <h1>Approvals</h1>

      <div className="toolbar toolbar-summary">
        {list.approvals && list.approvals.length > 0 && (
          <p className="message">{waitingCount(list.approvals.length)} waiting for approval</p>
        )}
        <button className="btn btn-secondary btn-small" type="button" onClick={approvals.reload} disabled={list.loading}>
          Refresh
        </button>
      </div>

      {approvals.outcome && <OutcomeMessage outcome={approvals.outcome} />}

      <div className="search-results" aria-busy={list.loading}>
        {list.loading && <LoadingBar />}

        {list.error !== null && (
          <ApiErrorMessage
            error={list.error}
            action="list approvals"
            forbidden={missingRoleMessage('see change requests', 'manage-realm')}
          />
        )}

        {list.approvals && (
          <div className={list.loading ? 'search-results-stale' : undefined}>
            {list.approvals.length > 0
              ? <ApprovalTable approvals={list.approvals} actions={approvals} />
              // After an approve or deny, its message above says enough: no second message under it.
              : !approvals.outcome && <p className="message" role="status">Nothing is waiting for approval.</p>}
          </div>
        )}
      </div>
    </main>
  )
}

type RowActions = Pick<ReturnType<typeof useApprovals>, 'rowState' | 'approve' | 'askToDeny' | 'cancelDeny' | 'deny'>

function ApprovalTable({ approvals, actions }: { approvals: Approval[]; actions: RowActions }) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col">Change</th>
          <th scope="col">Repos</th>
          <th scope="col">User</th>
          <th scope="col">Requested by</th>
          <th scope="col">Approvals</th>
          <th scope="col" className="table-actions"><span className="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {approvals.map(approval => (
          <ApprovalRow key={approval.changeRequest.id} approval={approval} state={actions.rowState(approval)} actions={actions} />
        ))}
      </tbody>
    </table>
  )
}

const COLUMN_COUNT = 6

function ApprovalRow({ approval, state, actions }: { approval: Approval; state: RowState; actions: RowActions }) {
  const { changeRequest } = approval
  const label = describe(approval)
  const busy = state.status === 'approving' || state.status === 'denying'
  const [detailsOpen, setDetailsOpen] = useState(false)
  const detailsId = useId()

  return (
    <>
      <tr className={detailsOpen ? 'row-expanded' : undefined}>
        <td>
          <span className="row-title">{actionLabel(changeRequest.actionType)}</span>
          <button
            className="link-button"
            type="button"
            aria-expanded={detailsOpen}
            aria-controls={detailsOpen ? detailsId : undefined}
            onClick={() => setDetailsOpen(open => !open)}
          >
            {detailsOpen ? 'Hide details' : 'Details'}
          </button>
        </td>
        <td>{approval.kind === 'repo' ? approval.repos.map(name => <span key={name} className="tag">{name}</span>) : '-'}</td>
        <td>{subject(approval) ?? '-'}</td>
        <td>{changeRequest.requestedBy ?? '-'}</td>
        <td>{progress(changeRequest)}</td>
        <td className="table-actions">
          {state.status === 'confirming-deny'
            ? (
              <>
                <span className="message">Deny this change?</span>{' '}
                <button className="btn btn-secondary btn-small" type="button" onClick={() => void actions.deny(approval)}>
                  Deny
                </button>{' '}
                <button className="btn btn-secondary btn-small" type="button" onClick={() => actions.cancelDeny(approval)}>
                  Cancel
                </button>
              </>
            )
            : (
              <>
                <button
                  className="btn btn-primary btn-small"
                  type="button"
                  disabled={busy}
                  aria-label={`Approve: ${label}`}
                  onClick={() => void actions.approve(approval)}
                >
                  {state.status === 'approving' ? 'Approving...' : 'Approve'}
                </button>{' '}
                <button
                  className="btn btn-secondary btn-small"
                  type="button"
                  disabled={busy}
                  aria-label={`Deny: ${label}`}
                  onClick={() => actions.askToDeny(approval)}
                >
                  {state.status === 'denying' ? 'Denying...' : 'Deny'}
                </button>
              </>
            )}
          {state.status === 'failed' && <ActionError action={state.action} error={state.error} />}
        </td>
      </tr>
      {/* A row of its own, across the table, so opening it never resizes the columns. It shows the whole request
          as TideCloak holds it: approving applies all of it, not just the part the table shows. */}
      {detailsOpen && (
        <tr id={detailsId} className="row-details">
          <td colSpan={COLUMN_COUNT}>
            <pre className="change-details">{JSON.stringify(unpackJson(changeRequest.rows ?? changeRequest), null, 2)}</pre>
          </td>
        </tr>
      )}
    </>
  )
}

function ActionError({ action, error }: { action: 'approve' | 'deny'; error: unknown }) {
  if (error instanceof EnclaveDeclinedError) {
    return <p className="message error" role="alert">Not approved: the Tide window was closed or declined.</p>
  }
  if (error instanceof ChangeRequestNotPendingError) {
    return <p className="message error" role="alert">{error.message}</p>
  }
  return (
    <ApiErrorMessage
      error={error}
      action={`${action} this change`}
      forbidden={`Your account isn't allowed to ${action} this change.`}
    />
  )
}

function OutcomeMessage({ outcome }: { outcome: Outcome }) {
  const label = describe(outcome.approval)
  if (outcome.kind === 'denied') return <p className="message" role="status">Denied: {label}.</p>

  const { committed, approvals, threshold } = outcome.result
  if (committed) return <p className="message" role="status">Approved and applied: {label}.</p>
  const count = approvals !== undefined && threshold !== undefined ? ` (${approvals} of ${threshold})` : ''
  return (
    <p className="message" role="status">
      Your approval is recorded{count}: {label}. It applies once enough admins have approved.
    </p>
  )
}

function waitingCount(count: number): string {
  return count === 1 ? '1 change' : `${count} changes`
}

// "Create role: commit-id", "Grant roles: commit-id for Alice Smith", "Create user: Alice Smith (alice)"
function describe(approval: Approval): string {
  const action = actionLabel(approval.changeRequest.actionType)
  const who = subject(approval)
  if (approval.kind === 'user-account') return `${action}: ${who}`
  return `${action}: ${approval.repos.join(', ')}${who ? ` for ${who}` : ''}`
}

// Who the change is about: the user being created or deleted, or whose repo access changes. null for a change to
// a repo itself.
function subject(approval: Approval): string | null {
  const { changeRequest } = approval
  if (approval.kind === 'user-account') {
    if (approval.user) return displayName(approval.user)
    return userDetailsLabel(approval.details) ?? changeRequest.entityId ?? 'a user'
  }
  if (isUserChange(approval)) return approval.user ? displayName(approval.user) : (changeRequest.entityId ?? 'unknown user')
  return null
}

// 'GRANT_ROLES' -> 'Grant roles'
function actionLabel(actionType: string): string {
  const words = actionType.toLowerCase().replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

// The count when TideCloak gives one; otherwise readyToCommit, never a made-up 0.
function progress(changeRequest: ChangeRequest): string {
  const { authorizationCount, threshold, authorizers, readyToCommit, blocked, blockedReason } = changeRequest
  if (blocked) return `Waiting for another change${blockedReason ? `: ${blockedReason}` : ''}`
  const names = authorizers?.length ? ` (${authorizers.map(a => a.username).join(', ')})` : ''
  if (authorizationCount !== undefined && threshold !== undefined) return `${authorizationCount} of ${threshold}${names}`
  return readyToCommit ? `Enough approvals${names}` : `Waiting${names}`
}
