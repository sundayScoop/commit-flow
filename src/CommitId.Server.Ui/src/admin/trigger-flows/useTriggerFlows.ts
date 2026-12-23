import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { listTriggerFlows } from './triggerFlowsApi.ts'

/** Loads every trigger flow as soon as TideCloak has started. */
export function useTriggerFlows() {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  return useLoad(signal => listTriggerFlows(server, signal), { loadInitially: !isInitializing })
}
