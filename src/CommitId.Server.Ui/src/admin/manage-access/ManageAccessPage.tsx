import SectionTabs, { type Section } from '../../components/SectionTabs.tsx'
import PolicyCount from '../policies/PolicyCount.tsx'
import PolicyList from '../policies/PolicyList.tsx'
import RepoRoleCount from '../roles/RepoRoleCount.tsx'
import RepoRoleList from '../roles/RepoRoleList.tsx'

/** What every tab of the page is given: the repo it is about. */
export type ManageAccessTabProps = { repoName: string }

// The page's tabs, in display order; the first one opens by default. Each opens at
// /admin-dashboard/manage-access/<repo>#<id>, and shows how many things it lists.
const TABS = [
  { id: 'roles', label: 'Roles', Component: RepoRoleList, Badge: RepoRoleCount },
  { id: 'policies', label: 'Policies', Component: PolicyList, Badge: PolicyCount },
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
