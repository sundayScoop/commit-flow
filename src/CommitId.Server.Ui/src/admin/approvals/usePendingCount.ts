import { useEffect, useEffectEvent, useSyncExternalStore } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { countApprovals } from './approvalsApi.ts'
import { pendingCount } from './pendingCount.ts'

const POLL_INTERVAL_MS = 10_000

/**
 * How many changes are waiting for approval (see approval.ts), checked now and every 10 seconds while someone
 * is signed in; null until known. Each check starts 10 seconds after the last one ended, so slow answers never
 * pile up, and checks are skipped while the browser tab is hidden. Use it in one place (the side menu's
 * Approvals badge): every caller polls.
 */
export function usePendingCount(): number | null {
  const admin = useTideCloakAdmin()
  const { authenticated } = useTideCloak()
  const count = useSyncExternalStore(pendingCount.subscribe, pendingCount.get)

  // An effect event: `admin` changes with every token refresh, and the poll should use the latest without
  // restarting.
  const check = useEffectEvent((signal: AbortSignal) => countApprovals(admin, signal))

  useEffect(() => {
    if (!authenticated) return
    const controller = new AbortController()
    const { signal } = controller
    let timer: ReturnType<typeof setTimeout> | undefined

    async function poll() {
      if (!document.hidden) {
        try {
          const found = await check(signal)
          if (!signal.aborted) pendingCount.set(found)
        } catch {
          if (!signal.aborted) pendingCount.set(null) // no badge rather than a stale or made-up number
        }
      }
      if (!signal.aborted) timer = setTimeout(poll, POLL_INTERVAL_MS)
    }

    void poll()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [authenticated])

  return authenticated ? count : null
}
