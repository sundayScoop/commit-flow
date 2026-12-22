import ApprovalsPage from './admin/approvals/ApprovalsPage.tsx'
import ManageAccessPage from './admin/manage-access/ManageAccessPage.tsx'
import PoliciesPage from './admin/policies/PoliciesPage.tsx'
import CreatePolicyPage from './admin/policies/create/CreatePolicyPage.tsx'
import EditPolicyPage from './admin/policies/edit/EditPolicyPage.tsx'
import { requestFromQuery } from './admin/policies/policyHrefs.ts'
import AddRepoPage from './admin/repos/AddRepoPage.tsx'
import GitReposPage from './admin/repos/GitReposPage.tsx'
import { repoNameFromQuery } from './admin/repos/repoHrefs.ts'
import AddRolePage from './admin/roles/AddRolePage.tsx'
import EditRolePage from './admin/roles/EditRolePage.tsx'
import { openedFromRepo } from './admin/roles/roleHrefs.ts'
import RolesPage from './admin/roles/RolesPage.tsx'
import AddUserPage from './admin/users/AddUserPage.tsx'
import UsersPage from './admin/users/UsersPage.tsx'
import ComingSoonPage from './pages/ComingSoonPage.tsx'
import HomePage from './pages/HomePage.tsx'
import LandingPage from './pages/LandingPage.tsx'
import LoginPage from './pages/LoginPage.tsx'
import { route } from './routing/route.ts'

/**
 * Every page of the app. To add one: add an entry here, then (if it belongs in the side menu) a link in
 * layout/navigation.ts. Link to it with href() from routing/href.ts, which only accepts paths listed here.
 *
 * Pages need a signed-in user and sit beside the side menu, unless the entry says otherwise. A `:name` segment
 * is a parameter, passed to `render` decoded; so is the query string, as its second argument.
 */
export const ROUTES = [
  route({ path: '/', access: 'public', layout: 'none', render: () => <LandingPage /> }),
  route({ path: '/login', access: 'public', layout: 'none', render: () => <LoginPage /> }),

  route({ path: '/home', render: () => <HomePage /> }),
  route({ path: '/admin-dashboard/repos', render: () => <GitReposPage /> }),
  // ?name=<name>: the name to start with (repoHrefs.ts).
  route({ path: '/admin-dashboard/repos/new', render: (_, query) => <AddRepoPage initialName={repoNameFromQuery(query)} /> }),
  route({ path: '/admin-dashboard/users', render: () => <UsersPage /> }),
  route({ path: '/admin-dashboard/users/new', render: () => <AddUserPage /> }),
  route({ path: '/admin-dashboard/approvals', render: () => <ApprovalsPage /> }),
  route({ path: '/admin-dashboard/roles', render: () => <RolesPage /> }),
  // ?repo=<name>: opened from that repo's Roles tab, which the back link returns to; the form picks it (roleHrefs.ts).
  route({ path: '/admin-dashboard/roles/new', render: (_, query) => <AddRolePage fromRepo={openedFromRepo(query)} /> }),
  route({
    path: '/admin-dashboard/roles/repo/:name',
    render: ({ name }) => <EditRolePage role={{ name, kind: 'repo' }} />,
  }),
  route({
    path: '/admin-dashboard/roles/global/:name',
    render: ({ name }) => <EditRolePage role={{ name, kind: 'global' }} />,
  }),
  route({ path: '/admin-dashboard/policies', render: () => <PoliciesPage /> }),
  // ?role=<name>&repo=<name>&action=<action>, no repo for a global role: the request the new policy's flow starts with (policyHrefs.ts).
  route({ path: '/admin-dashboard/policies/new', render: (_, query) => <CreatePolicyPage request={requestFromQuery(query)} /> }),
  // After /new, which would otherwise be read as a policy's id.
  route({ path: '/admin-dashboard/policies/:id', render: ({ id }) => <EditPolicyPage id={id} /> }),
  route({
    path: '/admin-dashboard/manage-access/:repoName',
    render: ({ repoName }) => <ManageAccessPage repoName={repoName} />,
  }),
  route({ path: '/docs', render: () => <ComingSoonPage title="Docs" /> }),
  route({ path: '/update', render: () => <ComingSoonPage title="Update" /> }),
] as const

/** Every route's path, e.g. '/home' or '/admin-dashboard/manage-access/:repoName'. */
export type RoutePath = (typeof ROUTES)[number]['path']
