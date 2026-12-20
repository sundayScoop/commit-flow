import { useState, type FormEvent } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import SubmitButton from '../../../components/SubmitButton.tsx'
import TextField from '../../../components/TextField.tsx'
import { useAction } from '../../../hooks/useAction.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { usePagedSearch } from '../../../hooks/usePagedSearch.ts'
import { href } from '../../../routing/href.ts'
import { searchRepoRoleNames } from '../../roles/repoRolesApi.ts'
import { useAdminSearch } from '../../shared/useAdminSearch.ts'
import { createPolicy, searchPolicies } from '../policiesApi.ts'
import { validatePolicyName, type NewPolicy, type Policy } from '../policy.ts'
import AddStepForm from './AddStepForm.tsx'
import FlowChecks from './FlowChecks.tsx'
import PolicyFlowCanvas from './PolicyFlowCanvas.tsx'
import { usePolicyFlowEditor } from './usePolicyFlowEditor.ts'

// The page at /admin-dashboard/policies/new, opened from the Policies page's Add Policy button: name a policy,
// and draw the flow that must happen before its action is carried out. Policies are repo-agnostic, so the roles
// steps pick from are every repo's role names (searchRepoRoleNames).
export default function CreatePolicyPage() {
  return (
    <main className="page">
      <a className="back-link" href={href('/admin-dashboard/policies')}>Back to Policies</a>
      <h1>Create policy</h1>
      {/* The editor brings each new step into view, which takes React Flow's viewport, kept by its provider. */}
      <ReactFlowProvider>
        <CreatePolicyForm />
      </ReactFlowProvider>
    </main>
  )
}

// Most roles the role dropdown offers, and most policies looked at. A handful of each.
const ROLE_LIMIT = 200
const POLICY_LIMIT = 200
const NO_POLICIES: readonly Policy[] = []

function CreatePolicyForm() {
  const editor = usePolicyFlowEditor()
  const roles = useAdminSearch(searchRepoRoleNames, { pageSize: ROLE_LIMIT })
  // So the request isn't given to a role that requests through another policy. Only a heads-up: createPolicy
  // refuses such a policy anyway, so if these don't load, creating says why instead.
  const policies = usePagedSearch((query, page) => searchPolicies(query, page), { pageSize: POLICY_LIMIT, loadInitially: true })
  const form = useForm({ name: '' }, ({ name }) => ({ name: validatePolicyName(name.trim()) }))
  // Shows that the checks stop it, once the admin has tried to create it.
  const [triedToCreate, setTriedToCreate] = useState(false)
  const create = useAction((policy: NewPolicy) => createPolicy(policy), {
    onDone: () => window.location.assign(href('/admin-dashboard/policies')),
  })

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setTriedToCreate(true)
    const fields = form.validated()
    if (fields && editor.problems.length === 0) void create.run({ name: fields.name.trim(), flow: editor.flow })
    else create.reset() // the last try's outcome no longer applies
  }

  return (
    <>
      <form className="policy-form" aria-label="Create policy" noValidate onSubmit={submit}>
        <TextField
          label="Policy name"
          name="policy-name"
          autoComplete="off"
          {...form.field('name')}
          trailing={<SubmitButton busy={create.running} busyLabel="Creating...">Create policy</SubmitButton>}
        />
        {triedToCreate && editor.problems.length > 0 && (
          <p className="message error" role="alert">The flow isn't complete yet: see the list under Checks.</p>
        )}
        {create.state.status === 'failed' && (
          <ApiErrorMessage error={create.state.error} action="create the policy" forbidden="Your account can't create policies." />
        )}
      </form>

      <div className="flow-editor">
        <PolicyFlowCanvas editor={editor} />
        <aside className="flow-sidebar" aria-label="Flow steps and checks">
          <AddStepForm
            roles={roles}
            hasRequest={editor.hasRequest}
            policies={policies.shown?.page.items ?? NO_POLICIES}
            onAdd={editor.addStep}
          />
          <FlowChecks problems={editor.problems} />
        </aside>
      </div>
    </>
  )
}
