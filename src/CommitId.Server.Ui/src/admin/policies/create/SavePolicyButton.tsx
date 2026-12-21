import { useState, type FormEvent } from 'react'
import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../../components/closeModal.ts'
import Modal from '../../../components/Modal.tsx'
import SubmitButton from '../../../components/SubmitButton.tsx'
import TextField from '../../../components/TextField.tsx'
import { useAction } from '../../../hooks/useAction.ts'
import { useForm } from '../../../hooks/useForm.ts'
import { href } from '../../../routing/href.ts'
import { createPolicy } from '../policiesApi.ts'
import { validatePolicyName } from '../policy.ts'
import type { FlowProblem, PolicyFlow } from '../policyFlow.ts'

type SavePolicyButtonProps = {
  /** The flow drawn, saved as the policy's. */
  flow: PolicyFlow
  /** What still stops it being a complete policy (findProblems); empty when it can be saved. */
  problems: readonly FlowProblem[]
}

// At the heading's right end: saves the flow as a policy. A complete flow asks for the policy's name in a modal, then
// is created, and the page goes back to the policy list; an incomplete one isn't, and a modal lists what it still
// lacks (findProblems in policyFlow.ts).
export default function SavePolicyButton({ flow, problems }: SavePolicyButtonProps) {
  const [open, setOpen] = useState<'name' | 'problems' | null>(null)

  return (
    <>
      <button className="btn btn-primary" type="button" onClick={() => setOpen(problems.length === 0 ? 'name' : 'problems')}>
        Save
      </button>
      {open === 'name' && <NamePolicyModal flow={flow} onClose={() => setOpen(null)} />}
      {open === 'problems' && <FlowProblemsModal problems={problems} onClose={() => setOpen(null)} />}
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
      <div className="modal-actions">
        <button className="btn btn-primary" type="button" onClick={e => closeModal(e.currentTarget)}>OK</button>
      </div>
    </Modal>
  )
}

// Asks for the policy's name, and creates it with the flow.
function NamePolicyModal({ flow, onClose }: { flow: PolicyFlow; onClose: () => void }) {
  const form = useForm({ name: '' }, ({ name }) => ({ name: validatePolicyName(name.trim()) }))
  const create = useAction(createPolicy, { onDone: () => window.location.assign(href('/admin-dashboard/policies')) })

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (fields) void create.run({ name: fields.name.trim(), flow })
  }

  return (
    <Modal title="Save policy" onClose={onClose}>
      <form className="modal-form" noValidate onSubmit={submit}>
        <TextField label="Policy name" name="policy-name" autoComplete="off" autoFocus {...form.field('name')} />
        {create.state.status === 'failed' && (
          <ApiErrorMessage error={create.state.error} action="save the policy" forbidden="Your account can't create policies." />
        )}
        <div className="modal-actions">
          <button className="btn btn-secondary" type="button" onClick={e => closeModal(e.currentTarget)}>
            Cancel
          </button>
          <SubmitButton busy={create.running} busyLabel="Saving...">Save</SubmitButton>
        </div>
      </form>
    </Modal>
  )
}
