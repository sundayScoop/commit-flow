import type { ReactNode } from 'react'
import GoToApprovalsLink from './GoToApprovalsLink.tsx'

type PendingApprovalMessageProps = {
  /** What's waiting, or what to do about it. */
  children: ReactNode
  /** The admin has to act before going on, not just wait: shown as a warning. */
  warning?: boolean
}

// Says a change is waiting for approval, with a link to the Approvals page.
export default function PendingApprovalMessage({ children, warning = false }: PendingApprovalMessageProps) {
  return (
    <div className={warning ? 'pending-approval warning' : 'pending-approval'} role="status">
      <p className="message">{children}</p>
      <GoToApprovalsLink />
    </div>
  )
}
