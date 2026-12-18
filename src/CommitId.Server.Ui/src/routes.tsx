import AdminDashboard from './admin/AdminDashboard.tsx'
import ManageAccessPage from './admin/manage-access/ManageAccessPage.tsx'
import CreatePolicyPage from './admin/manage-access/policies/create/CreatePolicyPage.tsx'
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
 * is a parameter, passed to `render` decoded.
 */
export const ROUTES = [
  route({ path: '/', access: 'public', layout: 'none', render: () => <LandingPage /> }),
  route({ path: '/login', access: 'public', layout: 'none', render: () => <LoginPage /> }),

  route({ path: '/home', render: () => <HomePage /> }),
  route({ path: '/admin-dashboard', render: () => <AdminDashboard /> }),
  route({
    path: '/admin-dashboard/manage-access/:repoName',
    render: ({ repoName }) => <ManageAccessPage repoName={repoName} />,
  }),
  route({
    path: '/admin-dashboard/manage-access/:repoName/policies/new',
    render: ({ repoName }) => <CreatePolicyPage repoName={repoName} />,
  }),
  route({ path: '/audit-log', render: () => <ComingSoonPage title="Audit Log" /> }),
  route({ path: '/docs', render: () => <ComingSoonPage title="Docs" /> }),
  route({ path: '/update', render: () => <ComingSoonPage title="Update" /> }),
] as const

/** Every route's path, e.g. '/home' or '/admin-dashboard/manage-access/:repoName'. */
export type RoutePath = (typeof ROUTES)[number]['path']
