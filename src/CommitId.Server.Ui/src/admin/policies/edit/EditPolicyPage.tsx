import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { useLoad } from '../../../hooks/useLoad.ts'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import PolicyEditorPage from '../create/PolicyEditorPage.tsx'
import { getPolicy } from '../policiesApi.ts'

// The page at /admin-dashboard/policies/<id>, opened from a role's policy for an action (RolePolicyCell.tsx,
// ManagePolicyLink.tsx), or from a row of a repo's Policies tab (PolicyList.tsx): the policy's flow, in the same editor
// as Create Policy, to change and save over it.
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
