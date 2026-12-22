import { useMemo, type ReactNode } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { isOnlyGlobal } from '../../roles/role.ts'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import { listRolesActingIn } from '../../roles/rolesApi.ts'
import { useAdminLoad } from '../../shared/useAdminLoad.ts'
import { requestOf, type Policy } from '../policy.ts'
import type { PolicyFlow } from '../policyFlow.ts'
import AddStepPanel from './AddStepPanel.tsx'
import { GlobalRolesContext } from './globalRolesContext.ts'
import PolicyFlowCanvas from './PolicyFlowCanvas.tsx'
import SavePolicyButton from './SavePolicyButton.tsx'
import { usePolicyFlowEditor } from './usePolicyFlowEditor.ts'

type PolicyEditorPageProps = {
  /** The page's heading, e.g. "Edit policy". */
  title: ReactNode
  /** The flow the diagram starts with: the policy's own when editing one. */
  initialFlow: PolicyFlow
  /** The policy being edited; none when creating one. */
  policy?: Policy
}

// A page to draw a policy's flow on and save it: what the Create Policy and Edit Policy pages show once they have a
// flow. The provider is for the editor, which moves React Flow's viewport to bring each new step into view.
export default function PolicyEditorPage(props: PolicyEditorPageProps) {
  return (
    <main className="page flow-page">
      <ReactFlowProvider>
        <PolicyEditor {...props} />
      </ReactFlowProvider>
    </main>
  )
}

// The heading with Save, Add a step, and the diagram, in that order (and the keyboard's). Wide, Add a step sits beside
// the diagram, under the heading's row; narrow, between the heading and the diagram (.flow-editor's grid in app.css).
function PolicyEditor({ title, initialFlow, policy }: PolicyEditorPageProps) {
  const editor = usePolicyFlowEditor(initialFlow)
  // The roles steps pick from depend on where the request is made (rolesActingIn in roles/role.ts). Every flow opens
  // with its request, which can't be changed here, so neither can its scope.
  const scope = requestOf(initialFlow)?.scope ?? { kind: 'global' }
  const { state: roles } = useAdminLoad((admin, signal) => listRolesActingIn(admin, scope, signal))
  const globalRoles = useMemo(() => {
    const loaded = roles.status === 'loaded' ? roles.data : []
    return new Set(loaded.filter(isOnlyGlobal).map(({ name }) => name))
  }, [roles])

  return (
    <div className="flow-editor">
      <div className="flow-head">
        <RolesBackLink />
        <div className="flow-heading">
          <h1>{title}</h1>
          <SavePolicyButton flow={editor.flow} problems={editor.problems} policy={policy} />
        </div>
      </div>
      <div className="flow-sidebar">
        <AddStepPanel roles={roles} flow={editor.flow} onAdd={editor.addStep} />
      </div>
      <GlobalRolesContext value={globalRoles}>
        <PolicyFlowCanvas editor={editor} />
      </GlobalRolesContext>
    </div>
  )
}
