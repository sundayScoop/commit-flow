import { useEffect, useEffectEvent, useRef, useState } from 'react'

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'loaded'; data: T }
  | { status: 'failed'; error: unknown }

export type LoadOptions = {
  /** Load as soon as this is true, e.g. once TideCloak has started. Until then the state stays 'loading'. */
  loadInitially: boolean
}

/**
 * State for one thing fetched whole (e.g. a role, for its edit page): loaded when `loadInitially` turns true, and
 * again on reload(), e.g. after changing it. Starting a load cancels the one still running, so an old answer never
 * replaces a newer one. For a searchable, paged list, use usePagedSearch instead.
 */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>, { loadInitially }: LoadOptions) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' })
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => () => inFlight.current?.abort(), []) // nothing lands after the page closes

  // When loadInitially turns true. An effect event, so the effect reruns only on that switch (see usePagedSearch).
  const loadFirst = useEffectEvent(() => reload())
  useEffect(() => {
    if (loadInitially) loadFirst()
  }, [loadInitially])

  function reload() {
    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller

    setState({ status: 'loading' })
    load(controller.signal).then(
      data => {
        if (!controller.signal.aborted) setState({ status: 'loaded', data })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'failed', error })
      },
    )
  }

  return { state, reload }
}
