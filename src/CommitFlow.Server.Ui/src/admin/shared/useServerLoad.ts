import { useTideCloak } from '@tidecloak/react'
import type { HttpClient } from '../../api/httpClient.ts'
import { useHttpClient } from '../../api/useHttpClient.ts'
import { useLoad } from '../../hooks/useLoad.ts'

/**
 * useLoad for CommitFlow.Server: loads one thing as soon as TideCloak has started.
 *
 *   const triggerFlows = useServerLoad(listTriggerFlows)
 */
export function useServerLoad<T>(load: (server: HttpClient, signal: AbortSignal) => Promise<T>) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  return useLoad(signal => load(server, signal), { loadInitially: !isInitializing })
}
