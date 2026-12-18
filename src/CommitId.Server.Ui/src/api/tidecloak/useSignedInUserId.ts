import { useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'

/**
 * The TideCloak user id of whoever is signed in (their access token's `sub`), or null while signed out or not yet
 * known. For the UI only, e.g. to stop admins deleting themselves; the server never trusts it.
 */
export function useSignedInUserId(): string | null {
  const { authenticated, getToken } = useTideCloak()
  const [id, setId] = useState<string | null>(null)

  useEffect(() => {
    if (!authenticated) return
    let current = true
    getToken().then(
      token => {
        if (current) setId(subjectOf(token))
      },
      () => {}, // no id: the UI just doesn't single anyone out
    )
    return () => {
      current = false
    }
  }, [authenticated, getToken])

  return authenticated ? id : null
}

// The `sub` claim of a JWT, read without checking the signature (the server checks it on every request).
function subjectOf(token: string | null): string | null {
  const payload = token?.split('.')[1]
  if (!payload) return null
  try {
    const json = atob(payload.replaceAll('-', '+').replaceAll('_', '/'))
    const { sub } = JSON.parse(json) as { sub?: unknown }
    return typeof sub === 'string' ? sub : null
  } catch {
    return null
  }
}
