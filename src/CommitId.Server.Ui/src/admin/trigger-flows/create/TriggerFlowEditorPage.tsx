import type { ReactNode } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import { listRolesActingIn } from '../../roles/rolesApi.ts'
import { useAdminLoad } from '../../shared/useAdminLoad.ts'
import { requestOf, type TriggerFlow } from '../triggerFlow.ts'
import type { Flow } from '../flow.ts'
import AddStepPanel from './AddStepPanel.tsx'
import FlowCanvas from './FlowCanvas.tsx'
import SaveTriggerFlowButton from './SaveTriggerFlowButton.tsx'
import { useFlowEditor } from './useFlowEditor.ts'

type TriggerFlowEditorPageProps = {
  /** The page's heading, e.g. "Edit trigger flow". */
  title: ReactNode
  /** The flow the diagram starts with: the trigger flow's own when editing one. */
  initialFlow: Flow
  /** The trigger flow being edited; none when creating one. */
  triggerFlow?: TriggerFlow
}

// The page for drawing and saving a trigger flow, shared by Create Trigger Flow and Edit Trigger Flow.
export default function TriggerFlowEditorPage(props: TriggerFlowEditorPageProps) {
  return (
    <main className="page flow-page">
      <ReactFlowProvider>
        <TriggerFlowEditor {...props} />
      </ReactFlowProvider>
    </main>
  )
}

// Lays out the heading, Add a step and the diagram.
function TriggerFlowEditor({ title, initialFlow, triggerFlow }: TriggerFlowEditorPageProps) {
  const editor = useFlowEditor(initialFlow)
  // The request can't change here, so neither can the roles that may act on it.
  const scope = requestOf(initialFlow)?.scope ?? { kind: 'global' }
  const { state: roles } = useAdminLoad((admin, signal) => listRolesActingIn(admin, scope, signal))

  return (
    <div className="flow-editor">
      <div className="flow-head">
        <RolesBackLink />
        <div className="flow-heading">
          <h1>{title}</h1>
          <SaveTriggerFlowButton flow={editor.flow} problems={editor.problems} triggerFlow={triggerFlow} />
        </div>
      </div>
      <div className="flow-sidebar">
        <AddStepPanel roles={roles} flow={editor.flow} onAdd={editor.addStep} />
      </div>
      <FlowCanvas editor={editor} />
    </div>
  )
}
