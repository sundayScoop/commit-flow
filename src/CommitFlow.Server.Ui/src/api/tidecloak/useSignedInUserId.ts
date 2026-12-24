import { useEffect, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'

/** The signed-in user's id, or null. For the UI only; the server never trusts it. */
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

// Reads a JWT's `sub` claim without checking the signature, which is the server's job.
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
