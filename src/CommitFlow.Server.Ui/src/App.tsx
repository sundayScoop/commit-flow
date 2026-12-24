import type { ReactNode } from 'react'
import { TideCloakContextProvider } from '@tidecloak/react'
import ApprovalsBadge from './admin/approvals/ApprovalsBadge.tsx'
import SiteLayout, { type MenuBadges } from './layout/SiteLayout.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { ROUTES } from './routes.tsx'
import { href } from './routing/href.ts'
import Router from './routing/Router.tsx'
import SetupGate from './setup/SetupGate.tsx'

// Requires DPoP-bound tokens: startup fails if the realm doesn't support them. Kept outside the component, as the
// provider reloads its config whenever this object changes.
const tideCloakOptions = { dpopConfig: { mode: 'strict', alg: 'EdDSA' } }

// Badges on side menu links. Wired here so the menu stays free of features.
const MENU_BADGES: MenuBadges = {
  '/admin-dashboard/approvals': ApprovalsBadge,
}

// The frame around a page, with the menu's badges.
function SiteFrame({ children }: { children: ReactNode }) {
  return <SiteLayout menuBadges={MENU_BADGES}>{children}</SiteLayout>
}

// TideCloak sign-in around a page. tidecloak.json is the client config, which setup made and CommitFlow.Server serves.
function withTideCloak(page: ReactNode) {
  return <TideCloakContextProvider configUrl="/tidecloak.json" config={tideCloakOptions}>{page}</TideCloakContextProvider>
}

// The app: the router, once Commit Flow has been set up.
export default function App() {
  return (
    <SetupGate withTideCloak={withTideCloak}>
      <Router routes={ROUTES} notFound={<NotFoundPage />} loginPath={href('/login')} SiteLayout={SiteFrame} />
    </SetupGate>
  )
}
