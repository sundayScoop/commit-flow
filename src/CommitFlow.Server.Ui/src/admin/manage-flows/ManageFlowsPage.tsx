import SectionTabs, { type Section } from '../../components/SectionTabs.tsx'
import RepoRoleCount from '../roles/RepoRoleCount.tsx'
import RepoRoleList from '../roles/RepoRoleList.tsx'
import TriggerFlowCount from '../trigger-flows/TriggerFlowCount.tsx'
import TriggerFlowList from '../trigger-flows/TriggerFlowList.tsx'

/** What every tab of the page is given: the repo it is about. */
export type ManageFlowsTabProps = { repoName: string }

// The page's tabs, in order; the first opens by default.
const TABS = [
  { id: 'trigger-flows', label: 'Trigger Flows', Component: TriggerFlowList, Badge: TriggerFlowCount },
  { id: 'roles', label: 'Roles', Component: RepoRoleList, Badge: RepoRoleCount },
] as const satisfies readonly Section<ManageFlowsTabProps>[]

export type ManageFlowsTabId = (typeof TABS)[number]['id']

// The page at /admin-dashboard/manage-flows/<repo name>: one tab per entry in TABS.
export default function ManageFlowsPage({ repoName }: ManageFlowsTabProps) {
  return (
    <main className="page">
      <h1>Manage Flows for "{repoName}" repo</h1>
      <SectionTabs label="Flow sections" sections={TABS} props={{ repoName }} />
    </main>
  )
}
