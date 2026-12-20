import type { ReactNode } from 'react'
import { TideCloakContextProvider } from '@tidecloak/react'
import ApprovalsBadge from './admin/approvals/ApprovalsBadge.tsx'
import SiteLayout, { type MenuBadges } from './layout/SiteLayout.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { ROUTES } from './routes.tsx'
import { href } from './routing/href.ts'
import Router from './routing/Router.tsx'

// DPoP-bound access tokens (RFC 9449), required by CommitId.Server.
// "strict": startup fails if the realm doesn't advertise DPoP, instead of quietly falling back to plain bearer tokens.
// Call APIs with `fetch` from useTideCloak(): it adds the DPoP proof. A DPoP token sent as plain Bearer gets a 401.
// Declared once here, not inline: the provider reloads its config whenever this object changes.
const tideCloakOptions = { dpopConfig: { mode: 'strict' } }

// Badges on side menu links, keyed by the link's href (checked against routes.tsx when compiling): Approvals
// carries the count of changes waiting for approval. Wired here, not in layout/navigation.ts: the menu stays
// free of features (see src/README.md).
const MENU_BADGES: MenuBadges = {
  '/admin-dashboard/approvals': ApprovalsBadge,
}

// The frame around a page, with the menu's badges.
function SiteFrame({ children }: { children: ReactNode }) {
  return <SiteLayout menuBadges={MENU_BADGES}>{children}</SiteLayout>
}

// tidecloak.json is the client adapter config downloaded from the TideCloak admin console, served from public/.
// tideCloakOptions is merged over it. The pages themselves are listed in routes.tsx.
export default function App() {
  return (
    <TideCloakContextProvider configUrl="/tidecloak.json" config={tideCloakOptions}>
      <Router routes={ROUTES} notFound={<NotFoundPage />} loginPath={href('/login')} SiteLayout={SiteFrame} />
    </TideCloakContextProvider>
  )
}
