import TabCount from '../../components/TabCount.tsx'
import { appliesInRepo } from './triggerFlow.ts'
import { useTriggerFlows } from './useTriggerFlows.ts'

// The number of trigger flows that apply in a repo, for its Trigger Flows tab.
export default function TriggerFlowCount({ repoName }: { repoName: string }) {
  const { state } = useTriggerFlows()
  const applying = state.status === 'loaded' ? state.data.filter(triggerFlow => appliesInRepo(triggerFlow, repoName)) : null
  return <TabCount count={applying && applying.length} />
}
