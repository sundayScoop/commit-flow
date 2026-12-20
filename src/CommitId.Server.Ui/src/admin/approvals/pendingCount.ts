// How many changes are waiting for approval (see approval.ts): one value for the whole app, so the menu's badge
// and the Approvals page agree. Whichever loads the pending list last sets it. No React in here; read it in
// a component with usePendingCount().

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
