// The number of pending changes, shared so the menu badge and the Approvals page agree. Read it with
// usePendingCount().

/** null until known, and when it can't be found out (e.g. the account can't see change requests). */
let count: number | null = null
const listeners = new Set<() => void>()

export const pendingCount = {
  get: (): number | null => count,

  set(value: number | null) {
    if (value === count) return
    count = value
    for (const listener of listeners) listener()
  },

  /** For useSyncExternalStore: calls `listener` on every change; returns the unsubscribe. */
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
