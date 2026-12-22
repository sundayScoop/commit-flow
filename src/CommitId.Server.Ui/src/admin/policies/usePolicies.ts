import { useLoad } from '../../hooks/useLoad.ts'
import { listPolicies } from './policiesApi.ts'

/** Loads every policy as the page opens. */
export function usePolicies() {
  return useLoad(listPolicies, { loadInitially: true })
}
