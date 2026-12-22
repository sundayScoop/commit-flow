import { useEffect, useEffectEvent, useRef, useState } from 'react'

export type LoadState<T> =
  | { status: 'loading' }
  | { status: 'loaded'; data: T }
  | { status: 'failed'; error: unknown }

export type LoadOptions = {
  /** Load as soon as this is true, e.g. once TideCloak has started. */
  loadInitially: boolean
}

/** Loads one thing, and again on reload(). A new load cancels the last. For a paged list, use usePagedSearch. */
export function useLoad<T>(load: (signal: AbortSignal) => Promise<T>, { loadInitially }: LoadOptions) {
  const [state, setState] = useState<LoadState<T>>({ status: 'loading' })
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => () => inFlight.current?.abort(), []) // nothing lands after the page closes

  // An effect event, so the effect reruns only when loadInitially changes.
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
