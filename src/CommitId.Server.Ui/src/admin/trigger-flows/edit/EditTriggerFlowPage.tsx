import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../../api/useHttpClient.ts'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import TriggerFlowEditorPage from '../create/TriggerFlowEditorPage.tsx'
import { getTriggerFlow } from '../triggerFlowsApi.ts'

// The Edit Trigger Flow page: loads a trigger flow and opens it in the editor.
export default function EditTriggerFlowPage({ id }: { id: string }) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  const { state } = useLoad(signal => getTriggerFlow(server, id, signal), { loadInitially: !isInitializing })

  if (state.status === 'loaded' && state.data) {
    return <TriggerFlowEditorPage title="Edit trigger flow" initialFlow={state.data.flow} triggerFlow={state.data} />
  }
  return (
    <main className="page">
      <RolesBackLink />
      <h1>Edit trigger flow</h1>
      {state.status === 'loading' && <p className="message">Loading the trigger flow...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action="load the trigger flow" forbidden="Your account can't view trigger flows." />
      )}
      {state.status === 'loaded' && <p className="message">There's no such trigger flow. It may have been deleted.</p>}
    </main>
  )
}
