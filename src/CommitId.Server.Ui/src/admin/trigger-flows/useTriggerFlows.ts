import { useServerLoad } from '../shared/useServerLoad.ts'
import { listTriggerFlows } from './triggerFlowsApi.ts'

/** Loads every trigger flow as soon as TideCloak has started. */
export function useTriggerFlows() {
  return useServerLoad(listTriggerFlows)
}
