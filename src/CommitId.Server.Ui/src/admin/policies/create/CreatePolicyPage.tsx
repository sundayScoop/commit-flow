import { ReactFlowProvider } from '@xyflow/react'
import { usePagedSearch } from '../../../hooks/usePagedSearch.ts'
import { href } from '../../../routing/href.ts'
import { searchRoleNames } from '../../roles/rolesApi.ts'
import { useAdminSearch } from '../../shared/useAdminSearch.ts'
import { searchPolicies } from '../policiesApi.ts'
import type { Policy } from '../policy.ts'
import AddStepForm from './AddStepForm.tsx'
import PolicyFlowCanvas from './PolicyFlowCanvas.tsx'
import SavePolicyButton from './SavePolicyButton.tsx'
import { usePolicyFlowEditor } from './usePolicyFlowEditor.ts'

// The page at /admin-dashboard/policies/new, opened from Add Policy on the policy list (PolicyList: the Policies
// page, and each repo's Policies tab): draw the flow that must happen before an action is carried out, and save it
// as a policy, naming it then (SavePolicyButton). Policies are repo-agnostic, so the roles steps pick from are every
// role's name, within any repo or global (searchRoleNames).
export default function CreatePolicyPage() {
  return (
    <main className="page flow-page">
      {/* The editor brings each new step into view, which takes React Flow's viewport, kept by its provider. */}
      <ReactFlowProvider>
        <PolicyEditor />
      </ReactFlowProvider>
    </main>
  )
}

// Most roles the role dropdown offers, and most policies looked at: far more than the handful there are of each.
const ROLE_LIMIT = 200
const POLICY_LIMIT = 200
const NO_POLICIES: readonly Policy[] = []

// The heading with Save, Add a step, and the diagram of the flow, in that order (and the keyboard's). Wide, Add a step
// sits beside the diagram, under the heading's row; narrow, between the heading and the diagram. Placed by
// .flow-editor's grid in app.css.
function PolicyEditor() {
  const editor = usePolicyFlowEditor()
  const roles = useAdminSearch(searchRoleNames, { pageSize: ROLE_LIMIT })
  // So the request isn't given to a role that requests through another policy. Only a heads-up: createPolicy
  // refuses such a policy anyway, so if these don't load, creating says why instead.
  const policies = usePagedSearch(searchPolicies, { pageSize: POLICY_LIMIT, loadInitially: true })

  return (
    <div className="flow-editor">
      <div className="flow-head">
        <a className="back-link" href={href('/admin-dashboard/policies')}>Back to Policies</a>
        <div className="flow-heading">
          <h1>Create policy</h1>
          <SavePolicyButton flow={editor.flow} problems={editor.problems} />
        </div>
      </div>
      <div className="flow-sidebar">
        <AddStepForm
          roles={roles}
          flow={editor.flow}
          policies={policies.shown?.page.items ?? NO_POLICIES}
          onAdd={editor.addStep}
        />
      </div>
      <PolicyFlowCanvas editor={editor} />
    </div>
  )
}
