import SectionTabs, { type Section } from '../../components/SectionTabs.tsx'
import RepoRoleCount from '../roles/RepoRoleCount.tsx'
import RepoRoleList from '../roles/RepoRoleList.tsx'
import TriggerFlowCount from '../trigger-flows/TriggerFlowCount.tsx'
import TriggerFlowList from '../trigger-flows/TriggerFlowList.tsx'

/** What every tab of the page is given: the repo it is about. */
export type ManageAccessTabProps = { repoName: string }

// The page's tabs, in order; the first opens by default.
const TABS = [
  { id: 'roles', label: 'Roles', Component: RepoRoleList, Badge: RepoRoleCount },
  { id: 'trigger-flows', label: 'Trigger Flows', Component: TriggerFlowList, Badge: TriggerFlowCount },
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
