import { href } from '../../../routing/href.ts'
import { searchRoleNames } from '../../roles/rolesApi.ts'
import { useAdminSearch } from '../../shared/useAdminSearch.ts'
import type { Policy } from '../policy.ts'
import type { PolicyFlow } from '../policyFlow.ts'
import AddStepForm from './AddStepForm.tsx'
import PolicyFlowCanvas from './PolicyFlowCanvas.tsx'
import SavePolicyButton from './SavePolicyButton.tsx'
import { usePolicyFlowEditor } from './usePolicyFlowEditor.ts'

type PolicyEditorProps = {
  /** The page's heading, e.g. "Create policy". */
  title: string
  /** The flow the diagram starts with: the policy's own when editing one. */
  initialFlow: PolicyFlow
  /** The policy being edited; none when creating one. */
  policy?: Policy
}

// Most roles the role dropdown offers: far more than the handful there are.
const ROLE_LIMIT = 200

// The Create Policy and Edit Policy pages' content: the heading with Save, Add a step, and the diagram of the flow, in
// that order (and the keyboard's). Wide, Add a step sits beside the diagram, under the heading's row; narrow, between
// the heading and the diagram. Placed by .flow-editor's grid in app.css. Policies are repo-agnostic, so the roles
// steps pick from are every role's name, within any repo or global (searchRoleNames).
//
// Uses React Flow's viewport (the editor brings each new step into view), so render it inside a <ReactFlowProvider>.
export default function PolicyEditor({ title, initialFlow, policy }: PolicyEditorProps) {
  const editor = usePolicyFlowEditor(initialFlow)
  const roles = useAdminSearch(searchRoleNames, { pageSize: ROLE_LIMIT })

  return (
    <div className="flow-editor">
      <div className="flow-head">
        <a className="back-link" href={href('/admin-dashboard/policies')}>Back to Policies</a>
        <div className="flow-heading">
          <h1>{title}</h1>
          <SavePolicyButton flow={editor.flow} problems={editor.problems} policy={policy} />
        </div>
      </div>
      <div className="flow-sidebar">
        <AddStepForm roles={roles} flow={editor.flow} onAdd={editor.addStep} />
      </div>
      <PolicyFlowCanvas editor={editor} />
    </div>
  )
}
