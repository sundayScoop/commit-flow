import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { useServerLoad } from '../../shared/useServerLoad.ts'
import TriggerFlowsBackLink from '../TriggerFlowsBackLink.tsx'
import TriggerFlowEditorPage from '../create/TriggerFlowEditorPage.tsx'
import { getTriggerFlow } from '../triggerFlowsApi.ts'

// The Edit Trigger Flow page: loads a trigger flow and opens it in the editor, only to look at while it's pending.
export default function EditTriggerFlowPage({ id }: { id: string }) {
  const { state } = useServerLoad((server, signal) => getTriggerFlow(server, id, signal))

  if (state.status === 'loaded' && state.data) {
    const title = state.data.pending ? 'View trigger flow' : 'Edit trigger flow'
    return <TriggerFlowEditorPage title={title} initialFlow={state.data.flow} triggerFlow={state.data} />
  }
  return (
    <main className="page">
      <TriggerFlowsBackLink />
      <h1>Edit trigger flow</h1>
      {state.status === 'loading' && <p className="message">Loading the trigger flow...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action="load the trigger flow" forbidden="Your account can't view trigger flows." />
      )}
      {state.status === 'loaded' && <p className="message">There's no such trigger flow. It may have been deleted.</p>}
    </main>
  )
}
