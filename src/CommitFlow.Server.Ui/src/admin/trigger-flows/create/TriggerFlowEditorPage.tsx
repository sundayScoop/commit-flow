import { useState, type ReactNode } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import TriggerFlowsBackLink from '../TriggerFlowsBackLink.tsx'
import { roleIn, type Role } from '../../roles/role.ts'
import { listRolesActingIn } from '../../roles/rolesApi.ts'
import { useAdminLoad } from '../../shared/useAdminLoad.ts'
import { requestOf, type TriggerFlow } from '../triggerFlow.ts'
import type { Flow, FlowProblem } from '../flow.ts'
import AddStepPanel from './AddStepPanel.tsx'
import ConnectRolesButton from './ConnectRolesButton.tsx'
import FlowCanvas from './FlowCanvas.tsx'
import PendingPanel from './PendingPanel.tsx'
import SaveTriggerFlowButton from './SaveTriggerFlowButton.tsx'
import { useFlowEditor } from './useFlowEditor.ts'

type TriggerFlowEditorPageProps = {
  /** The page's heading, e.g. "Edit trigger flow". */
  title: ReactNode
  /** The flow the diagram starts with: the trigger flow's own when editing one. */
  initialFlow: Flow
  /** The trigger flow being edited; none when creating one. */
  triggerFlow?: TriggerFlow
  /** Connect Roles finds only this repo's own roles; every role if not given. */
  repoName?: string | null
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

const NO_ROLE_PROBLEM: FlowProblem = { message: 'Connect at least one role first: use Connect Roles, beside Save.' }

// Lays out the heading, Add a step and the diagram.
function TriggerFlowEditor({ title, initialFlow, triggerFlow, repoName }: TriggerFlowEditorPageProps) {
  // A pending trigger flow is only shown: what's being approved mustn't change.
  const readOnly = triggerFlow?.pending ?? false
  const editor = useFlowEditor(initialFlow, readOnly)
  // Which role the request is for can't change here, so neither can the roles that may act on it.
  const request = requestOf(initialFlow)
  const requestScope = request?.scope ?? { kind: 'global' }
  const { state: roles } = useAdminLoad((admin, signal) => listRolesActingIn(admin, requestScope, signal))

  // A new flow for a role starts connected to it.
  const [connectedRoles, setConnectedRoles] = useState<readonly Role[]>(() =>
    (triggerFlow?.triggerRoles ?? (request ? [request] : [])).map(({ role, scope }) => roleIn(role, scope)),
  )
  const needsConnecting = connectedRoles.length === 0
  const problems = needsConnecting ? [NO_ROLE_PROBLEM, ...editor.problems] : editor.problems
  // Whether Connect Roles is drawing the eye, after Save said a role is needed.
  const [pointToConnect, setPointToConnect] = useState(false)

  return (
    <div className="flow-editor">
      <div className="flow-head">
        <TriggerFlowsBackLink />
        <div className="flow-heading">
          <h1>{title}</h1>
          {!readOnly && (
            <div className="flow-heading-actions">
              {/* A flow created for a role has its one role already. */}
              {!request && (
                <ConnectRolesButton
                  connected={connectedRoles}
                  onChange={setConnectedRoles}
                  repoName={repoName}
                  shining={pointToConnect}
                  onShineEnd={() => setPointToConnect(false)}
                />
              )}
              <SaveTriggerFlowButton
                flow={editor.flow}
                triggerRoles={connectedRoles.map(({ name, scope }) => ({ role: name, scope }))}
                problems={problems}
                triggerFlow={triggerFlow}
                onProblemsClosed={() => setPointToConnect(needsConnecting)}
              />
            </div>
          )}
        </div>
      </div>
      <div className="flow-sidebar">
        {readOnly ? <PendingPanel /> : <AddStepPanel roles={roles} flow={editor.flow} onAdd={editor.addStep} />}
      </div>
      <FlowCanvas editor={editor} />
    </div>
  )
}
