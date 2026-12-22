import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import LoadingBar from '../../components/LoadingBar.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import ApprovalTable from './ApprovalTable.tsx'
import { changeCount, outcomeText } from './approvalText.ts'
import { useApprovals } from './useApprovals.ts'

// The page at /admin-dashboard/approvals, from the side menu: changes waiting for approval, to approve or deny:
// changes to roles (within repositories, and global) and to who has them, and user accounts being created or deleted. Nothing else
// pending in TideCloak is shown here (see approval.ts). Requests made together, e.g. a role added to several
// repositories, show as one row that opens up (see groupApprovals.ts).
export default function ApprovalsPage() {
  const page = useApprovals()
  const { list } = page

  return (
    <main className="page">
      <h1>Approvals</h1>

      {/* With rows ticked, the count gives way to what can be done with them: the bar keeps its height, so the
          table under it doesn't move. */}
      <div className="toolbar toolbar-summary">
        {page.selection.length > 0
          ? (
            <SelectionActions
              count={page.selection.length}
              approving={page.approvingSelected}
              onApprove={() => void page.approveSelected()}
              onClear={page.clearSelection}
            />
          )
          : list.approvals && list.approvals.length > 0 && (
            <p className="message">{changeCount(list.approvals.length)} waiting for approval</p>
          )}
        <button className="btn btn-secondary btn-small toolbar-end" type="button" onClick={page.reload} disabled={list.loading}>
          Refresh
        </button>
      </div>

      {page.outcome && <p className="message" role="status">{outcomeText(page.outcome)}</p>}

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
              ? <ApprovalTable items={page.items} count={list.approvals.length} actions={page} />
              // After an approve or deny, its message above says enough: no second message under it.
              : !page.outcome && <p className="message" role="status">Nothing is waiting for approval.</p>}
          </div>
        )}
      </div>
    </main>
  )
}

type SelectionActionsProps = {
  /** How many rows are ticked. */
  count: number
  /** Approving the ticked rows is running. */
  approving: boolean
  onApprove: () => void
  onClear: () => void
}

// In the bar above the table while rows are ticked: how many, and approving or unticking them all.
function SelectionActions({ count, approving, onApprove, onClear }: SelectionActionsProps) {
  return (
    <>
      <p className="message">
        {approving
          ? `Approving ${changeCount(count)}. If a Tide window opens, approve them there.`
          : <><strong>{count}</strong> selected</>}
      </p>
      <button
        className="btn btn-primary btn-small"
        type="button"
        disabled={approving}
        onClick={onApprove}
      >
        {approving ? 'Approving...' : `Approve ${changeCount(count)}`}
      </button>
      <button
        className="btn btn-secondary btn-small"
        type="button"
        disabled={approving}
        onClick={onClear}
      >
        Clear selection
      </button>
    </>
  )
}
