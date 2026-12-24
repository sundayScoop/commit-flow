import { href } from '../../routing/href.ts'
import { manageAccessHref } from '../manage-access/manageAccessHref.ts'

type RolesBackLinkProps = {
  /** The repo whose Roles tab the page was opened from; none for the Users page. */
  fromRepo?: string | null
}

// The link back to where a role page was opened from: a repo's Roles tab, or the Users page.
export default function RolesBackLink({ fromRepo }: RolesBackLinkProps) {
  return fromRepo
    ? <a className="back-link" href={manageAccessHref(fromRepo, 'roles')}>Back to {fromRepo}'s roles</a>
    : <a className="back-link" href={href('/admin-dashboard/users')}>Back to Users</a>
}
