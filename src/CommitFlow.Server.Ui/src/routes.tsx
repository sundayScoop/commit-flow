import ApprovalsPage from './admin/approvals/ApprovalsPage.tsx'
import ManageAccessPage from './admin/manage-access/ManageAccessPage.tsx'
import CreateTriggerFlowPage from './admin/trigger-flows/create/CreateTriggerFlowPage.tsx'
import EditTriggerFlowPage from './admin/trigger-flows/edit/EditTriggerFlowPage.tsx'
import TriggerFlowsPage from './admin/trigger-flows/TriggerFlowsPage.tsx'
import { repoFromQuery, requestFromQuery } from './admin/trigger-flows/triggerFlowHrefs.ts'
import AddRepoPage from './admin/repos/AddRepoPage.tsx'
import GitReposPage from './admin/repos/GitReposPage.tsx'
import { repoNameFromQuery } from './admin/repos/repoHrefs.ts'
import AddRolePage from './admin/roles/AddRolePage.tsx'
import EditRolePage from './admin/roles/EditRolePage.tsx'
import { openedFromRepo } from './admin/roles/roleHrefs.ts'
import AddUserPage from './admin/users/AddUserPage.tsx'
import UsersPage from './admin/users/UsersPage.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import HomePage from './pages/HomePage.tsx'
import LandingPage from './pages/LandingPage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import { route } from './routing/route.ts'

/**
 * Every page of the app. To add one, add an entry here, and a link in layout/navigation.ts if it belongs in the
 * menu.
 *
 * Pages need a signed-in user and show the side menu, unless the entry says otherwise. `render` is given the path's
 * `:name` parameters and the query string.
 */
export const ROUTES = [
  route({ path: '/', access: 'public', layout: 'none', render: () => <LandingPage /> }),
  route({ path: '/login', access: 'public', layout: 'none', render: () => <LoginPage /> }),
  // Only listed for links: setup/SetupGate.tsx shows the page, in place of the router.
  route({ path: '/setup', access: 'public', layout: 'none', render: () => null }),

  route({ path: '/home', render: () => <HomePage /> }),
  route({ path: '/admin-dashboard/repos', render: () => <GitReposPage /> }),
  // ?name=<name>: the name to start with (repoHrefs.ts).
  route({ path: '/admin-dashboard/repos/new', render: (_, query) => <AddRepoPage initialName={repoNameFromQuery(query)} /> }),
  route({ path: '/admin-dashboard/users', render: () => <UsersPage /> }),
  route({ path: '/admin-dashboard/users/new', render: () => <AddUserPage /> }),
  route({ path: '/admin-dashboard/approvals', render: () => <ApprovalsPage /> }),
  // ?repo=<name>: the repo it was opened from.
  route({ path: '/admin-dashboard/roles/new', render: (_, query) => <AddRolePage fromRepo={openedFromRepo(query)} /> }),
  route({
    path: '/admin-dashboard/roles/repo/:name',
    render: ({ name }) => <EditRolePage role={{ name, kind: 'repo' }} />,
  }),
  route({
    path: '/admin-dashboard/roles/global/:name',
    render: ({ name }) => <EditRolePage role={{ name, kind: 'global' }} />,
  }),
  route({ path: '/admin-dashboard/trigger-flows', render: () => <TriggerFlowsPage /> }),
  // ?role=<name>&repo=<name>&action=<action>: the request the trigger flow starts with, if any. No repo means
  // a global role. ?repo=<name> alone: a flow with no role yet, to connect that repo's roles to.
  route({
    path: '/admin-dashboard/trigger-flows/new',
    render: (_, query) => <CreateTriggerFlowPage request={requestFromQuery(query)} repoName={repoFromQuery(query)} />,
  }),
  // After /new, which would otherwise be read as a trigger flow's id.
  route({ path: '/admin-dashboard/trigger-flows/:id', render: ({ id }) => <EditTriggerFlowPage id={id} /> }),
  route({
    path: '/admin-dashboard/manage-access/:repoName',
    render: ({ repoName }) => <ManageAccessPage repoName={repoName} />,
  }),
  route({ path: '/docs', render: () => <ComingSoonPage title="Docs" /> }),
  route({ path: '/update', render: () => <ComingSoonPage title="Update" /> }),
] as const

/** Every route's path, e.g. '/home' or '/admin-dashboard/manage-access/:repoName'. */
export type RoutePath = (typeof ROUTES)[number]['path']
