import { href } from '../../../routing/href.ts'
import { listRolesActingIn } from '../../roles/rolesApi.ts'
import { useAdminLoad } from '../../shared/useAdminLoad.ts'
import { requestOf, type Policy } from '../policy.ts'
import type { PolicyFlow } from '../policyFlow.ts'
import AddStepPanel from './AddStepPanel.tsx'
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

// The Create Policy and Edit Policy pages' content: the heading with Save, Add a step, and the diagram of the flow, in
// that order (and the keyboard's). Wide, Add a step sits beside the diagram, under the heading's row; narrow, between
// the heading and the diagram. Placed by .flow-editor's grid in app.css. The roles steps pick
// from depend on where the request is made: the repo's and the global ones, or every role for a global request
// (rolesActingIn in roles/role.ts).
//
// Uses React Flow's viewport (the editor brings each new step into view), so render it inside a <ReactFlowProvider>.
export default function PolicyEditor({ title, initialFlow, policy }: PolicyEditorProps) {
  const editor = usePolicyFlowEditor(initialFlow)
  // Every flow opens with its request, which can't be changed here, so neither can its scope.
  const scope = requestOf(initialFlow)?.scope ?? { kind: 'global' }
  const roles = useAdminLoad((admin, signal) => listRolesActingIn(admin, scope, signal))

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
        <AddStepPanel roles={roles.state} flow={editor.flow} onAdd={editor.addStep} />
      </div>
      <PolicyFlowCanvas editor={editor} />
    </div>
  )
}
