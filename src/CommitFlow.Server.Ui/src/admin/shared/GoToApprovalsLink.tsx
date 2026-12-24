import type { MouseEvent } from 'react'
import { href } from '../../routing/href.ts'

// A link to the Approvals page, for a message about a change waiting for approval.
export default function GoToApprovalsLink({ onFollow }: {
  /** Called on a plain click, e.g. to close a modal; not when opening a new tab. */
  onFollow?: (e: MouseEvent<HTMLAnchorElement>) => void
}) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return // new tab or window: stays here
    onFollow?.(e)
  }

  return (
    <a className="btn btn-secondary btn-small" href={href('/admin-dashboard/approvals')} onClick={onClick}>
      Go to Approvals
    </a>
  )
}
