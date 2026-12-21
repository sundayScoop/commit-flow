import { useId, useState } from 'react'
import { ChangeRequestNotPendingError, EnclaveDeclinedError } from '../../api/tidecloak/changeRequests.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { classNames } from '../../components/classNames.ts'
import { scopeLabel, type RoleScope } from '../roles/role.ts'
import { scopesOf, type Approval } from './approval.ts'
import { actionLabel, changeCount, describe, progress, subject } from './approvalText.ts'
import type { ApprovalGroup, ApprovalListItem } from './groupApprovals.ts'
import { unpackJson } from './unpackJson.ts'
import type { RowState, useApprovals } from './useApprovals.ts'

// The Approvals page's table: a row per change request, and a row per group of them (see groupApprovals.ts) that
// opens to show its requests, each with its own row.

/** What the table needs from useApprovals(): rows' states, selection, and the actions. */
export type TableActions = Pick<
  ReturnType<typeof useApprovals>,
  | 'rowState' | 'approve' | 'askToDeny' | 'cancelDeny' | 'deny' | 'approveGroup' | 'denyGroup'
  | 'selection' | 'isSelected' | 'toggleSelected' | 'selectMany' | 'selectAll' | 'clearSelection' | 'approvingSelected'
>

const COLUMN_COUNT = 7

/** `count`: how many requests there are, in groups or not. */
export default function ApprovalTable({ items, count, actions }: {
  items: readonly ApprovalListItem[]
  count: number
  actions: TableActions
}) {
  return (
    <table className="table">
      <thead>
        <tr>
          <th scope="col" className="table-select">
            <SelectAllBox count={count} actions={actions} />
          </th>
          <th scope="col">Change</th>
          <th scope="col">Repos</th>
          <th scope="col">User</th>
          <th scope="col">Requested by</th>
          <th scope="col">Approvals</th>
          <th scope="col" className="table-actions"><span className="visually-hidden">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        {items.map(item => (item.kind === 'group'
          ? <GroupRows key={item.group.key} group={item.group} actions={actions} />
          : <ApprovalRow key={item.approval.changeRequest.id} approval={item.approval} actions={actions} />))}
      </tbody>
    </table>
  )
}

// Ticks every row, or unticks them all once every row is ticked. Shows a dash (indeterminate) while only some are.
function SelectAllBox({ count, actions }: { count: number; actions: TableActions }) {
  const ticked = actions.selection.length
  const all = ticked > 0 && ticked === count
  return (
    <TickBox
      label="Select all"
      ticked={all}
      partlyTicked={ticked > 0 && !all}
      disabled={actions.approvingSelected}
      onChange={all ? actions.clearSelection : actions.selectAll}
    />
  )
}

// A group's row, standing for all its requests: what they do together, and approving or denying them all. Opened,
// each request follows it in a row of its own.
function GroupRows({ group, actions }: { group: ApprovalGroup; actions: TableActions }) {
  const { title, members } = group
  const [open, setOpen] = useState(false)
  const [confirmingDeny, setConfirmingDeny] = useState(false)

  const states = members.map(actions.rowState)
  const approving = states.some(state => state.status === 'approving')
  const denying = states.some(state => state.status === 'denying')
  const busy = approving || denying
  const failed = states.filter(state => state.status === 'failed').length
  const ticked = members.filter(actions.isSelected).length
  const allTicked = ticked === members.length
  // When some of its requests didn't go through, the closed group says so; once opened, each request's row says why.
  const showFailed = failed > 0 && !open

  return (
    <>
      <tr className={classNames(open && 'row-group-open', showFailed && 'row-expanded', allTicked && 'row-selected')}>
        <td className="table-select">
          <TickBox
            label={`Select: ${title}`}
            ticked={allTicked}
            partlyTicked={ticked > 0 && !allTicked}
            disabled={busy}
            onChange={() => actions.selectMany(members, !allTicked)}
          />
        </td>
        <td>
          <span className="row-title">{title}</span>
          <button className="link-button" type="button" aria-expanded={open} onClick={() => setOpen(isOpen => !isOpen)}>
            {open ? 'Hide changes' : `Show ${changeCount(members.length)}`}
          </button>
        </td>
        <td><RepoTags scopes={scopesOf(members)} /></td>
        <td>{distinctJoined(members.map(subject)) ?? '-'}</td>
        <td>{distinctJoined(members.map(m => m.changeRequest.requestedBy)) ?? '-'}</td>
        {/* One figure when they all stand the same; otherwise each request's row has its own. */}
        <td>{sameValue(members.map(m => progress(m.changeRequest))) ?? 'Varies'}</td>
        <ApproveDenyCell
          label={title}
          denyQuestion={confirmingDeny ? `Deny all ${members.length}?` : null}
          approving={approving}
          denying={denying}
          onApprove={() => void actions.approveGroup(group)}
          onAskToDeny={() => setConfirmingDeny(true)}
          onDeny={() => {
            setConfirmingDeny(false)
            void actions.denyGroup(group)
          }}
          onCancelDeny={() => setConfirmingDeny(false)}
        />
      </tr>
      {showFailed && (
        <tr className={classNames('row-details', allTicked && 'row-selected')}>
          <td colSpan={COLUMN_COUNT}>
            <p className="message error" role="alert">
              {failed} of {changeCount(members.length)} didn't go through.{' '}
              <button className="link-button" type="button" onClick={() => setOpen(true)}>See why</button>
            </p>
          </td>
        </tr>
      )}
      {open && members.map(approval => (
        <ApprovalRow key={approval.changeRequest.id} approval={approval} actions={actions} inGroup />
      ))}
    </>
  )
}

// One request's row. `inGroup`: it is shown under its group's row, which is open.
function ApprovalRow({ approval, actions, inGroup = false }: { approval: Approval; actions: TableActions; inGroup?: boolean }) {
  const { changeRequest } = approval
  const state: RowState = actions.rowState(approval)
  const label = describe(approval)
  const busy = state.status === 'approving' || state.status === 'denying'
  const selected = actions.isSelected(approval)
  const [detailsOpen, setDetailsOpen] = useState(false)
  const detailsId = useId()
  const rowClass = (...names: (string | false)[]) => classNames(...names, inGroup && 'row-member', selected && 'row-selected')

  return (
    <>
      <tr className={rowClass((detailsOpen || state.status === 'failed') && 'row-expanded')}>
        <td className="table-select">
          <TickBox
            label={`Select: ${label}`}
            ticked={selected}
            disabled={busy}
            onChange={() => actions.toggleSelected(approval)}
          />
        </td>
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
        <td>{approval.kind === 'repo' ? <RepoTags scopes={approval.scopes} /> : '-'}</td>
        <td>{subject(approval) ?? '-'}</td>
        <td>{changeRequest.requestedBy ?? '-'}</td>
        <td>{progress(changeRequest)}</td>
        <ApproveDenyCell
          label={label}
          denyQuestion={state.status === 'confirming-deny' ? 'Deny this change?' : null}
          approving={state.status === 'approving'}
          denying={state.status === 'denying'}
          onApprove={() => void actions.approve(approval)}
          onAskToDeny={() => actions.askToDeny(approval)}
          onDeny={() => void actions.deny(approval)}
          onCancelDeny={() => actions.cancelDeny(approval)}
        />
      </tr>
      {/* Why the last approve or deny failed: across the table under the row, like the details below, so a long
          message never widens the buttons' column. */}
      {state.status === 'failed' && (
        <tr className={rowClass('row-details', detailsOpen && 'row-expanded')}>
          <td colSpan={COLUMN_COUNT}>
            <ActionError action={state.action} error={state.error} />
          </td>
        </tr>
      )}
      {/* A row of its own, across the table, so opening it never resizes the columns. It shows the whole request
          as TideCloak holds it: approving applies all of it, not just the part the table shows. */}
      {detailsOpen && (
        <tr id={detailsId} className={rowClass('row-details')}>
          <td colSpan={COLUMN_COUNT}>
            <pre className="change-details">{JSON.stringify(unpackJson(changeRequest.rows ?? changeRequest), null, 2)}</pre>
          </td>
        </tr>
      )}
    </>
  )
}

type ApproveDenyCellProps = {
  /** What the row is, for screen readers: the buttons read "Approve: <label>" and "Deny: <label>". */
  label: string
  /** Asked once Deny is pressed, e.g. "Deny this change?"; null until then. */
  denyQuestion: string | null
  approving: boolean
  denying: boolean
  onApprove: () => void
  /** Deny was pressed: the caller asks first, by giving a denyQuestion. */
  onAskToDeny: () => void
  /** The deny was confirmed. */
  onDeny: () => void
  onCancelDeny: () => void
}

// The last cell of a request's row or a group's: Approve and Deny, or, once Deny is pressed, its question with Deny
// and Cancel.
function ApproveDenyCell({ label, denyQuestion, approving, denying, onApprove, onAskToDeny, onDeny, onCancelDeny }: ApproveDenyCellProps) {
  const busy = approving || denying
  return (
    <td className="table-actions">
      {denyQuestion !== null
        ? (
          <>
            <span className="message">{denyQuestion}</span>{' '}
            <button className="btn btn-secondary btn-small" type="button" onClick={onDeny}>Deny</button>{' '}
            <button className="btn btn-secondary btn-small" type="button" onClick={onCancelDeny}>Cancel</button>
          </>
        )
        : (
          <>
            <button
              className="btn btn-primary btn-small"
              type="button"
              disabled={busy}
              aria-label={`Approve: ${label}`}
              onClick={onApprove}
            >
              {approving ? 'Approving...' : 'Approve'}
            </button>{' '}
            <button
              className="btn btn-secondary btn-small"
              type="button"
              disabled={busy}
              aria-label={`Deny: ${label}`}
              onClick={onAskToDeny}
            >
              {denying ? 'Denying...' : 'Deny'}
            </button>
          </>
        )}
    </td>
  )
}

// A row's checkbox. `partlyTicked`: a dash (indeterminate), for a box standing for several of which only some are
// ticked.
function TickBox({ label, ticked, partlyTicked = false, disabled, onChange }: {
  label: string
  ticked: boolean
  partlyTicked?: boolean
  disabled: boolean
  onChange: () => void
}) {
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={ticked}
      ref={box => {
        if (box) box.indeterminate = partlyTicked
      }}
      disabled={disabled}
      onChange={onChange}
    />
  )
}

function RepoTags({ scopes }: { scopes: readonly RoleScope[] }) {
  if (scopes.length === 0) return '-'
  return scopes.map(scopeLabel).map(name => <span key={name} className="tag">{name}</span>)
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

// The different values, each once, joined with commas; null for none.
function distinctJoined(values: readonly (string | null | undefined)[]): string | null {
  const distinct = distinctValues(values)
  return distinct.length > 0 ? distinct.join(', ') : null
}

// The value they all have; null when they differ, or there are none.
function sameValue(values: readonly (string | null | undefined)[]): string | null {
  const distinct = distinctValues(values)
  return distinct.length === 1 ? distinct[0] : null
}

function distinctValues(values: readonly (string | null | undefined)[]): string[] {
  return [...new Set(values.filter((value): value is string => Boolean(value)))]
}
