import { useState } from 'react'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../../components/closeModal.ts'
import Modal from '../../../components/Modal.tsx'
import { useAction } from '../../../hooks/useAction.ts'
import { href } from '../../../routing/href.ts'
import { createPolicy, updatePolicy } from '../policiesApi.ts'
import type { Policy } from '../policy.ts'
import type { FlowProblem, PolicyFlow } from '../policyFlow.ts'

type SavePolicyButtonProps = {
  /** The flow drawn, saved as the policy's. */
  flow: PolicyFlow
  /** What still stops it being a complete policy (findProblems); empty when it can be saved. */
  problems: readonly FlowProblem[]
  /** The policy being edited, saved over; none to create one. */
  policy?: Policy
}

// At the heading's right end: saves the flow as soon as it's clicked, as a new policy or over the edited one, then opens
// the Roles page, where each role shows its policies. An incomplete flow isn't saved: a modal lists what it still lacks
// (findProblems in policyFlow.ts). Nor is one that saving refuses (e.g. its role has a policy for that action already): a
// modal says why.
export default function SavePolicyButton({ flow, problems, policy }: SavePolicyButtonProps) {
  const [showProblems, setShowProblems] = useState(false)
  const save = useAction(
    (saving: PolicyFlow) => (policy ? updatePolicy({ id: policy.id, flow: saving }) : createPolicy({ flow: saving })),
    { onDone: () => window.location.assign(href('/admin-dashboard/roles')) },
  )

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
      {save.state.status === 'failed' && (
        <Modal title="The policy wasn't saved" onClose={save.reset}>
          <ApiErrorMessage
            error={save.state.error}
            action="save the policy"
            forbidden={`Your account can't ${policy ? 'change' : 'create'} policies.`}
          />
          <OkButton />
        </Modal>
      )}
    </>
  )
}

// What stops the flow being saved yet, one line each. Nothing in the diagram changes while it's open, so the list
// can't go stale.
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
