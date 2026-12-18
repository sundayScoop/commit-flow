import SectionTabs, { type Section } from '../../components/SectionTabs.tsx'
import RepoPoliciesTab from './policies/RepoPoliciesTab.tsx'
import RepoRolesTab from './roles/RepoRolesTab.tsx'
import RepoUsersTab from './users/RepoUsersTab.tsx'

/** What every tab of the page is given: the repo it is about. */
export type ManageAccessTabProps = { repoName: string }

// The page's tabs, in display order; the first one opens by default. A tab without a Component shows only its
// heading. Each opens at /admin-dashboard/manage-access/<repo>#<id>.
const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'users', label: 'Users', Component: RepoUsersTab },
  { id: 'roles', label: 'Roles', Component: RepoRolesTab },
  { id: 'policies', label: 'Policies', Component: RepoPoliciesTab },
] as const satisfies readonly Section<ManageAccessTabProps>[]

export type ManageAccessTabId = (typeof TABS)[number]['id']

// The page at /admin-dashboard/manage-access/<repo name>: one tab per entry in TABS.
export default function ManageAccessPage({ repoName }: ManageAccessTabProps) {
  return (
    <main className="page">
      <h1>Manage Access for "{repoName}" repo</h1>
      <SectionTabs label="Access sections" sections={TABS} props={{ repoName }} />
    </main>
  )
}
