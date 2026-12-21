import { useEffect, type ComponentType, type ReactNode } from 'react'
import { Authenticated, Unauthenticated } from '@tidecloak/react'
import { findRoute, type Route } from './route.ts'

type RouterProps = {
  routes: readonly Route[]
  /** Shown, to signed-in users beside the side menu, for a path no route matches. */
  notFound: ReactNode
  /** Where anyone who isn't signed in is sent from a page that needs them to be. */
  loginPath: string
  /** The frame around a page whose route has layout 'site' (the default): the side menu. */
  SiteLayout: ComponentType<{ children: ReactNode }>
}

// Picks the page for the browser's path and wraps it as its route says: the side menu or none, and a sign-in check.
// Every page is a full load (links are plain <a> tags, and CommitId.Server answers any path with index.html), so
// the URL is read once, as the page loads.
export default function Router({ routes, notFound, loginPath, SiteLayout }: RouterProps) {
  const found = findRoute(routes, window.location.pathname)
  const page = found ? found.route.render(found.params, new URLSearchParams(window.location.search)) : notFound
  const layout = found?.route.layout ?? 'site'
  const access = found?.route.access ?? 'signed-in'

  const framed = layout === 'site' ? <SiteLayout>{page}</SiteLayout> : page
  if (access === 'public') return framed

  // Authenticated and Unauthenticated render nothing until TideCloak knows which applies.
  return (
    <>
      <Authenticated>{framed}</Authenticated>
      <Unauthenticated>
        <Redirect to={loginPath} />
      </Unauthenticated>
    </>
  )
}

// replace(), not a link: Back then skips the page that bounced, rather than bouncing again.
function Redirect({ to }: { to: string }) {
  useEffect(() => window.location.replace(to), [to])
  return null
}
