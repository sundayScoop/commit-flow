import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import PolicyEditorPage from '../create/PolicyEditorPage.tsx'
import { getPolicy } from '../policiesApi.ts'

// The Edit Policy page: loads a policy and opens it in the editor.
export default function EditPolicyPage({ id }: { id: string }) {
  const { state } = useLoad(() => getPolicy(id), { loadInitially: true })

  if (state.status === 'loaded' && state.data) {
    return <PolicyEditorPage title="Edit policy" initialFlow={state.data.flow} policy={state.data} />
  }
  return (
    <main className="page">
      <RolesBackLink />
      <h1>Edit policy</h1>
      {state.status === 'loading' && <p className="message">Loading the policy...</p>}
      {state.status === 'failed' && (
        <ApiErrorMessage error={state.error} action="load the policy" forbidden="Your account can't view policies." />
      )}
      {state.status === 'loaded' && <p className="message">There's no such policy. It may have been deleted.</p>}
    </main>
  )
}
