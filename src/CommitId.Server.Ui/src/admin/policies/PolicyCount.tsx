import TabCount from '../../components/TabCount.tsx'
import { usePolicies } from './usePolicies.ts'

// How many policies there are: the count on a repo's Manage Access page's Policies tab, which lists them all, as
// policies are repo-agnostic (PolicyList).
export default function PolicyCount() {
  const { state } = usePolicies()
  return <TabCount count={state.status === 'loaded' ? state.data.length : null} />
}
