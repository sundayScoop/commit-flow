import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import { useLoad } from '../../hooks/useLoad.ts'
import { listPolicies } from './policiesApi.ts'

/** Loads every policy as soon as TideCloak has started. */
export function usePolicies() {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  return useLoad(signal => listPolicies(server, signal), { loadInitially: !isInitializing })
}
