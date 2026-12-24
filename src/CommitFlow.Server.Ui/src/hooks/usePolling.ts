import { useEffect, useEffectEvent } from 'react'

/** Calls `poll` every `intervalMs` while `active`, waiting for each call to end before the next. Failed calls are ignored. */
export function usePolling(poll: () => Promise<void>, { active, intervalMs }: { active: boolean; intervalMs: number }) {
  const tick = useEffectEvent(poll)

  useEffect(() => {
    if (!active) return
    let stopped = false
    let timer: number | undefined

    function schedule() {
      timer = window.setTimeout(() => {
        void tick().catch(() => {}).then(() => {
          if (!stopped) schedule()
        })
      }, intervalMs)
    }

    schedule()
    return () => {
      stopped = true
      window.clearTimeout(timer)
    }
  }, [active, intervalMs])
}
