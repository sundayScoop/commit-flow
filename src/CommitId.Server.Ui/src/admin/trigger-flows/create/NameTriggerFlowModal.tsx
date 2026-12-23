import type { FormEvent } from 'react'
import { closeModal } from '../../../components/closeModal.ts'
import Modal from '../../../components/Modal.tsx'
import TextField from '../../../components/TextField.tsx'
import { useForm } from '../../../hooks/useForm.ts'

type NameTriggerFlowModalProps = {
  /** What the field starts with. */
  initialName: string
  /** Save was pressed, with a name: the caller saves the trigger flow. The modal then closes itself. */
  onSave: (name: string) => void
  /** The modal closed, saved or not: the caller stops rendering it. */
  onClose: () => void
}

// Asks for a new trigger flow's name before it is saved.
export default function NameTriggerFlowModal({ initialName, onSave, onClose }: NameTriggerFlowModalProps) {
  const form = useForm({ name: initialName }, ({ name }) => ({ name: name.trim() ? null : 'Enter a name.' }))

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (!fields) return
    onSave(fields.name.trim())
    closeModal(e.currentTarget)
  }

  return (
    <Modal title="Name this trigger flow" onClose={onClose}>
      <form className="modal-form" noValidate onSubmit={submit}>
        <TextField label="Trigger flow name" name="trigger-flow-name" autoComplete="off" autoFocus {...form.field('name')} />
        <div className="modal-actions">
          <button className="btn btn-secondary" type="button" onClick={e => closeModal(e.currentTarget)}>Cancel</button>
          <button className="btn btn-primary" type="submit">Save</button>
        </div>
      </form>
    </Modal>
  )
}
