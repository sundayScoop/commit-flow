import { useState } from 'react'
import { useHttpClient } from '../../../api/useHttpClient.ts'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../../components/closeModal.ts'
import Modal from '../../../components/Modal.tsx'
import { useAction } from '../../../hooks/useAction.ts'
import { href } from '../../../routing/href.ts'
import GoToApprovalsLink from '../../shared/GoToApprovalsLink.tsx'
import { createTriggerFlow, updateTriggerFlow } from '../triggerFlowsApi.ts'
import type { NewTriggerFlow, TriggerFlow, TriggerRole } from '../triggerFlow.ts'
import type { FlowProblem, Flow } from '../flow.ts'
import NameTriggerFlowModal from './NameTriggerFlowModal.tsx'

type SaveTriggerFlowButtonProps = {
  /** The flow drawn, saved as the trigger flow's. */
  flow: Flow
  /** The roles connected, saved with it. */
  triggerRoles: readonly TriggerRole[]
  /** What still stops it being a complete trigger flow (findProblems); empty when it can be saved. */
  problems: readonly FlowProblem[]
  /** The trigger flow being edited, saved over; none to create one. */
  triggerFlow?: TriggerFlow
  /** The admin closed the modal listing the problems. */
  onProblemsClosed: () => void
}

// Saves the flow, asking for a name if it's new, shows its change request's id if it has one, with a link to Approvals,
// then goes to the Trigger Flows page. If it can't be saved, a modal says why.
export default function SaveTriggerFlowButton({
  flow,
  triggerRoles,
  problems,
  triggerFlow,
  onProblemsClosed,
}: SaveTriggerFlowButtonProps) {
  const [showProblems, setShowProblems] = useState(false)
  const [askingName, setAskingName] = useState(false)
  // Kept here, so it's still filled in if saving fails and is tried again.
  const [name, setName] = useState(triggerFlow?.name ?? '')
  const server = useHttpClient('')
  const save = useAction(
    (saving: NewTriggerFlow) =>
      triggerFlow ? updateTriggerFlow(server, { ...saving, id: triggerFlow.id }) : createTriggerFlow(server, saving),
    { onDone: ({ changeRequestId }) => { if (!changeRequestId) goToTriggerFlows() } },
  )

  const changeRequestId = save.state.status === 'done' ? save.state.result.changeRequestId : null

  function click() {
    if (problems.length > 0) setShowProblems(true)
    else if (triggerFlow) void save.run({ name, flow, triggerRoles })
    else setAskingName(true)
  }

  function saveAs(newName: string) {
    setName(newName)
    void save.run({ name: newName, flow, triggerRoles })
  }

  function closeProblems() {
    setShowProblems(false)
    onProblemsClosed()
  }

  return (
    <>
      <button className="btn btn-primary" type="button" aria-disabled={save.running} onClick={click}>
        {save.running ? 'Saving...' : 'Save'}
      </button>
      {showProblems && <FlowProblemsModal problems={problems} onClose={closeProblems} />}
      {askingName && <NameTriggerFlowModal initialName={name} onSave={saveAs} onClose={() => setAskingName(false)} />}
      {changeRequestId && (
        <Modal title="Trigger flow saved" onClose={goToTriggerFlows}>
          <p className="message">It needs approval. Change request ID: <span className="tag">{changeRequestId}</span></p>
          <div className="modal-actions">
            {/* Doesn't close the modal: closing it goes to the Trigger Flows page instead. */}
            <GoToApprovalsLink />
            <button className="btn btn-primary" type="button" onClick={e => closeModal(e.currentTarget)}>OK</button>
          </div>
        </Modal>
      )}
      {save.state.status === 'failed' && (
        <Modal title="The trigger flow wasn't saved" onClose={save.reset}>
          <ApiErrorMessage
            error={save.state.error}
            action="save the trigger flow"
            forbidden={`Your account can't ${triggerFlow ? 'change' : 'create'} trigger flows.`}
          />
          <OkButton />
        </Modal>
      )}
    </>
  )
}

function goToTriggerFlows() {
  window.location.assign(href('/admin-dashboard/trigger-flows'))
}

// Lists what the flow still needs before it can be saved.
function FlowProblemsModal({ problems, onClose }: { problems: readonly FlowProblem[]; onClose: () => void }) {
  return (
    <Modal title="The flow isn't complete yet" onClose={onClose}>
      <p className="message">Fix these, then save again:</p>
      <ul className="flow-problems">
        {/* A step has at most one problem with each wording, so the pair is unique. */}
        {problems.map(problem => <li key={`${problem.stepId ?? ''}:${problem.message}`}>{problem.message}</li>)}
      </ul>
      <OkButton />
    </Modal>
  )
}

function OkButton() {
  return (
    <div className="modal-actions">
      <button className="btn btn-primary" type="button" onClick={e => closeModal(e.currentTarget)}>OK</button>
    </div>
  )
}
