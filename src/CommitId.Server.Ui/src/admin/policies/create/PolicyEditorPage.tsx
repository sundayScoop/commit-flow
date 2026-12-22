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

// The page for drawing and saving a policy's flow, shared by Create Policy and Edit Policy.
export default function PolicyEditorPage(props: PolicyEditorPageProps) {
  return (
    <main className="page flow-page">
      <ReactFlowProvider>
        <PolicyEditor {...props} />
      </ReactFlowProvider>
    </main>
  )
}

// Lays out the heading, Add a step and the diagram.
function PolicyEditor({ title, initialFlow, policy }: PolicyEditorPageProps) {
  const editor = usePolicyFlowEditor(initialFlow)
  // The request can't change here, so neither can the roles that may act on it.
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
