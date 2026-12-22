import { href } from '../../routing/href.ts'
import { manageAccessHref } from '../manage-access/manageAccessHref.ts'

type RolesBackLinkProps = {
  /** The repo whose Roles tab the page was opened from; none for the Roles page. */
  fromRepo?: string | null
}

// The link back to the list of roles a page was opened from.
export default function RolesBackLink({ fromRepo }: RolesBackLinkProps) {
  return fromRepo
    ? <a className="back-link" href={manageAccessHref(fromRepo, 'roles')}>Back to {fromRepo}'s roles</a>
    : <a className="back-link" href={href('/admin-dashboard/roles')}>Back to Roles</a>
}
