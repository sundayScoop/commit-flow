import type { ReactNode } from 'react'
import { TideCloakContextProvider } from '@tidecloak/react'
import ApprovalsBadge from './admin/approvals/ApprovalsBadge.tsx'
import SiteLayout, { type MenuBadges } from './layout/SiteLayout.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { ROUTES } from './routes.tsx'
import { href } from './routing/href.ts'
import Router from './routing/Router.tsx'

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

// The app: TideCloak sign-in around the router. tidecloak.json is the client config, served from public/.
export default function App() {
  return (
    <TideCloakContextProvider configUrl="/tidecloak.json" config={tideCloakOptions}>
      <Router routes={ROUTES} notFound={<NotFoundPage />} loginPath={href('/login')} SiteLayout={SiteFrame} />
    </TideCloakContextProvider>
  )
}
