import { useEffect, useRef, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { href } from '../routing/href.ts'

// The login page: signs in straight away, then goes to the home page.
export default function LoginPage() {
  return (
    <main className="page">
      <h1>Sign in</h1>
      <LoginState />
    </main>
  )
}

// Remembers that a sign-in was tried. If it came back without a session, show the button rather than loop forever.
const AUTO_LOGIN_KEY = 'commitflow.autoLoginAttempted'

// Where everyone lands once signed in.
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
