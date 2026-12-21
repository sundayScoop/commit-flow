import { href } from '../../routing/href.ts'
import { manageAccessHref } from '../manage-access/manageAccessHref.ts'

// The link above the Add Role and Edit Role pages' heading, back where the page was opened from: a repo's Roles tab
// (see roleHrefs.ts), or the Roles page.
export default function RolesBackLink({ fromRepo }: { fromRepo: string | null }) {
  return fromRepo
    ? <a className="back-link" href={manageAccessHref(fromRepo, 'roles')}>Back to {fromRepo}'s roles</a>
    : <a className="back-link" href={href('/admin-dashboard/roles')}>Back to Roles</a>
}
