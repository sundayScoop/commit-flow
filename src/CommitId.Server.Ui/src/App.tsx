import { TideCloakContextProvider } from '@tidecloak/react'
import SiteLayout from './layout/SiteLayout.tsx'
import NotFoundPage from './pages/NotFoundPage.tsx'
import { ROUTES } from './routes.tsx'
import { href } from './routing/href.ts'
import Router from './routing/Router.tsx'

// DPoP-bound access tokens (RFC 9449), required by CommitId.Server.
// "strict": startup fails if the realm doesn't advertise DPoP, instead of quietly falling back to plain bearer tokens.
// Call APIs with `fetch` from useTideCloak(): it adds the DPoP proof. A DPoP token sent as plain Bearer gets a 401.
// Declared once here, not inline: the provider reloads its config whenever this object changes.
const tideCloakOptions = { dpopConfig: { mode: 'strict' } }

// tidecloak.json is the client adapter config downloaded from the TideCloak admin console, served from public/.
// tideCloakOptions is merged over it. The pages themselves are listed in routes.tsx.
export default function App() {
  return (
    <TideCloakContextProvider configUrl="/tidecloak.json" config={tideCloakOptions}>
      <Router routes={ROUTES} notFound={<NotFoundPage />} loginPath={href('/login')} SiteLayout={SiteLayout} />
    </TideCloakContextProvider>
  )
}
