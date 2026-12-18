import { useEffect, useRef, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { href } from '../routing/href.ts'

// The page at /login, opened by the landing page, by any page that needs a signed-in user, and by
// `commitid auth login`. Signs in straight away, then sends the browser on to AFTER_LOGIN.
export default function LoginPage() {
  return (
    <main className="page">
      <h1>Sign in</h1>
      <LoginState />
    </main>
  )
}

// Set just before /login sends the browser to TideCloak, cleared once signed in. Finding it set while still
// signed out means the last attempt came back without a session (cancelled, or failed): show the button
// instead of redirecting again, or a failing sign-in would loop forever.
const AUTO_LOGIN_KEY = 'commitid.autoLoginAttempted'

// Where everyone lands once signed in. TideCloak brings the browser back to /login (where sign-in started), and
// /login sends it on here. replace(), not a link: Back then skips /login rather than bouncing off it.
const AFTER_LOGIN = href('/home')

function LoginState() {
  const { authenticated, isInitializing, initError, login } = useTideCloak()
  // Read once, as the page loads: did this visit come back from an automatic attempt?
  const [returnedFromAttempt] = useState(() => sessionStorage.getItem(AUTO_LOGIN_KEY) !== null)
  const autoLoginFailed = !isInitializing && !initError && !authenticated && returnedFromAttempt
  const handled = useRef(false) // StrictMode runs effects twice in development; act once

  // Sign in automatically as soon as TideCloak knows there is no session; once signed in, go home.
  useEffect(() => {
    if (isInitializing || initError) return
    if (authenticated || returnedFromAttempt) {
      sessionStorage.removeItem(AUTO_LOGIN_KEY) // signed in, or showing the button: the next visit tries again
      if (authenticated) window.location.replace(AFTER_LOGIN)
      return
    }
    if (handled.current) return
    handled.current = true

    sessionStorage.setItem(AUTO_LOGIN_KEY, '1')
    login()
  }, [isInitializing, initError, authenticated, returnedFromAttempt, login])

  if (initError) {
    return <p className="error">Could not start TideCloak: {initError.message}</p>
  }

  if (authenticated) {
    return <p>Signed in. Taking you to your home page...</p> // shown only until the effect above redirects
  }

  if (autoLoginFailed) {
    return (
      <>
        <p>Sign-in didn't complete.</p>
        <button className="btn btn-primary" onClick={login}>Log in</button>
      </>
    )
  }

  return <p>Signing you in...</p>
}
