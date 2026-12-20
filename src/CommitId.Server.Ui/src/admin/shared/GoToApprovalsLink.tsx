import type { MouseEvent } from 'react'
import { href } from '../../routing/href.ts'

// "Go to Approvals", for a message about a change waiting for approval. A plain link to the Approvals page; a
// normal click also runs onFollow (e.g. to close the modal it's in), and it opens in a new tab as usual.
export default function GoToApprovalsLink({ onFollow }: {
  /** A plain click, about to follow the link, e.g. to close the modal it's in. Not called for a new tab or window. */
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
