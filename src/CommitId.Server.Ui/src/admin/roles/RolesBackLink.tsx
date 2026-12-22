import { href } from '../../routing/href.ts'
import { manageAccessHref } from '../manage-access/manageAccessHref.ts'

type RolesBackLinkProps = {
  /** The repo whose Roles tab the page was opened from; none for the Roles page. */
  fromRepo?: string | null
}

// The link above the heading of a page about a role or its policy (Add Role, Edit Role, Create Policy, Edit Policy),
// back to a list of roles: a repo's Roles tab, or the Roles page.
export default function RolesBackLink({ fromRepo }: RolesBackLinkProps) {
  return fromRepo
    ? <a className="back-link" href={manageAccessHref(fromRepo, 'roles')}>Back to {fromRepo}'s roles</a>
    : <a className="back-link" href={href('/admin-dashboard/roles')}>Back to Roles</a>
}
