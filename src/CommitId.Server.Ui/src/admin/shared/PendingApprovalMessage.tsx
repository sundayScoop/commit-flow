import type { ReactNode } from 'react'
import GoToApprovalsLink from './GoToApprovalsLink.tsx'

type PendingApprovalMessageProps = {
  /** What's waiting, or what to do about it. */
  children: ReactNode
  /** The admin has to act on the Approvals page before going on, not just wait: shown as a yellow notice. */
  warning?: boolean
}

// What to show when a change was sent for approval rather than made: what's waiting (children), and the way to
// the Approvals page. WriteOutcomeMessage uses it; use it directly for a message WriteOutcomeMessage can't say.
export default function PendingApprovalMessage({ children, warning = false }: PendingApprovalMessageProps) {
  return (
    <div className={warning ? 'pending-approval warning' : 'pending-approval'} role="status">
      <p className="message">{children}</p>
      <GoToApprovalsLink />
    </div>
  )
}
