import type { ReactNode } from 'react'
import GoToApprovalsLink from './GoToApprovalsLink.tsx'

// What to show when a change was sent for approval rather than made: what's waiting (children), and the way to
// the Approvals page. WriteOutcomeMessage uses it; use it directly for a message WriteOutcomeMessage can't say.
export default function PendingApprovalMessage({ children }: { children: ReactNode }) {
  return (
    <div className="pending-approval" role="status">
      <p className="message">{children}</p>
      <GoToApprovalsLink />
    </div>
  )
}
