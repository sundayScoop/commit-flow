import { useLoad } from '../../hooks/useLoad.ts'
import { listPolicies } from './policiesApi.ts'

/**
 * Every policy, loaded as the page opens: to find the ones roles ask for actions through (policyFor in policy.ts).
 * Its `state` is loading, loaded with the policies, or failed.
 */
export function usePolicies() {
  return useLoad(listPolicies, { loadInitially: true })
}
