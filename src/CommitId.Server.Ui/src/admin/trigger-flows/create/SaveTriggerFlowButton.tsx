import { useState } from 'react'
import { useHttpClient } from '../../../api/useHttpClient.ts'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../../components/closeModal.ts'
import Modal from '../../../components/Modal.tsx'
import { useAction } from '../../../hooks/useAction.ts'
import { href } from '../../../routing/href.ts'
import { createTriggerFlow, updateTriggerFlow } from '../triggerFlowsApi.ts'
import type { TriggerFlow } from '../triggerFlow.ts'
import type { FlowProblem, Flow } from '../flow.ts'

type SaveTriggerFlowButtonProps = {
  /** The flow drawn, saved as the trigger flow's. */
  flow: Flow
  /** What still stops it being a complete trigger flow (findProblems); empty when it can be saved. */
  problems: readonly FlowProblem[]
  /** The trigger flow being edited, saved over; none to create one. */
  triggerFlow?: TriggerFlow
}

// Saves the flow, shows its change request's id if it has one, then goes to the Roles page. If it can't be saved, a
// modal says why.
export default function SaveTriggerFlowButton({ flow, problems, triggerFlow }: SaveTriggerFlowButtonProps) {
  const [showProblems, setShowProblems] = useState(false)
  const server = useHttpClient('')
  const save = useAction(
    (saving: Flow) =>
      triggerFlow ? updateTriggerFlow(server, { id: triggerFlow.id, flow: saving }) : createTriggerFlow(server, { flow: saving }),
    { onDone: ({ changeRequestId }) => { if (!changeRequestId) goToRoles() } },
  )

  const changeRequestId = save.state.status === 'done' ? save.state.result.changeRequestId : null

  function click() {
    if (problems.length > 0) setShowProblems(true)
    else void save.run(flow)
  }

  return (
    <>
      <button className="btn btn-primary" type="button" aria-disabled={save.running} onClick={click}>
        {save.running ? 'Saving...' : 'Save'}
      </button>
      {showProblems && <FlowProblemsModal problems={problems} onClose={() => setShowProblems(false)} />}
      {changeRequestId && (
        <Modal title="Trigger flow saved" onClose={goToRoles}>
          <p className="message">It needs approval. Change request ID: <span className="tag">{changeRequestId}</span></p>
          <OkButton />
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

function goToRoles() {
  window.location.assign(href('/admin-dashboard/roles'))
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
