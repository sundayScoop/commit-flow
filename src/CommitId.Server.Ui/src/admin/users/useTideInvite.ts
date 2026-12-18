import { useEffect, useEffectEvent, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { createTideInvite, type InviteReturn, type TideInvite } from '../../api/tidecloak/tideAccounts.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'

export type TideInviteState =
  | { status: 'creating' }
  | { status: 'ready'; invite: TideInvite }
  | { status: 'failed'; error: unknown }

export type CopyState = 'idle' | 'copied' | 'failed'

// State of the "Tide link" modal: makes an invite link for the user as it opens, and copies it on request.
// The link brings them back to this app's home page once they've linked their account.
export function useTideInvite(userId: string) {
  const admin = useTideCloakAdmin()
  const { getConfig } = useTideCloak()
  const [state, setState] = useState<TideInviteState>({ status: 'creating' })
  const [copy, setCopy] = useState<CopyState>('idle')

  // An effect event: `admin` changes with token refreshes, which shouldn't make a second link.
  const create = useEffectEvent((signal: AbortSignal) =>
    createTideInvite(admin, userId, { returnTo: returnToThisApp(getConfig().resource), signal }))

  useEffect(() => {
    // No reset to 'creating' here: the modal mounts afresh for each user it opens for, starting in that state.
    const controller = new AbortController()
    create(controller.signal).then(
      invite => {
        if (!controller.signal.aborted) setState({ status: 'ready', invite })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'failed', error })
      },
    )
    // StrictMode's trial unmount aborts the first request; its remount makes the link again.
    return () => controller.abort()
  }, [userId])

  async function copyLink() {
    if (state.status !== 'ready') return
    try {
      await navigator.clipboard.writeText(state.invite.url)
      setCopy('copied')
    } catch {
      setCopy('failed') // e.g. clipboard permission refused: the view tells them to copy it by hand
    }
  }

  return { state, copy, copyLink }
}

// This app's home page, as the client it signs in with (tidecloak.json's "resource"); its origin is one of that
// client's valid redirect URIs. Undefined before TideCloak's config has loaded: the link then just doesn't return.
function returnToThisApp(clientId: unknown): InviteReturn | undefined {
  if (typeof clientId !== 'string' || !clientId) return undefined
  return { clientId, redirectUri: `${window.location.origin}/` }
}
