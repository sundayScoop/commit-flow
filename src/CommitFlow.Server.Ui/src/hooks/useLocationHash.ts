import { useSyncExternalStore } from 'react'

// The URL's #fragment as React state.

const listeners = new Set<() => void>()

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  window.addEventListener('hashchange', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('hashchange', listener)
  }
}

function read(): string {
  try {
    return decodeURIComponent(window.location.hash.slice(1))
  } catch {
    return '' // badly encoded: as if there were none
  }
}

export function useLocationHash(): string {
  return useSyncExternalStore(subscribe, read)
}

/** Sets the hash in place: no new history entry (Back doesn't step through it) and no scrolling. */
export function replaceLocationHash(hash: string) {
  history.replaceState(history.state, '', `#${encodeURIComponent(hash)}`)
  for (const listener of listeners) listener()
}
