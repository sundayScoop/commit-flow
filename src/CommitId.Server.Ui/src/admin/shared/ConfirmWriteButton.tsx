import { useState, type ReactNode } from 'react'
import type { HttpClient } from '../../api/httpClient.ts'
import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import { closeModal } from '../../components/closeModal.ts'
import Modal from '../../components/Modal.tsx'
import GoToApprovalsLink from './GoToApprovalsLink.tsx'
import { useAdminAction } from './useAdminAction.ts'

export type ConfirmWriteButtonProps = {
  /** The button's text, e.g. "Delete". */
  label: string
  /** Its accessible name when the text alone is unclear, e.g. "Delete Alice Smith". */
  'aria-label'?: string
  /** The modal's title, e.g. "Delete Alice Smith?". */
  title: string
  /** What will happen, shown before anything is done. */
  question: ReactNode
  /** The confirming button's text, e.g. "Delete user", and its text while the change runs, e.g. "Deleting...". */
  confirmLabel: string
  busyLabel: string
  /** 'danger' (the default) makes the confirming button red, for something that can't be undone. */
  tone?: 'danger' | 'primary'
  /** Makes the change, with the admin client. */
  run: (admin: HttpClient) => Promise<WriteOutcome>
  /** Shown once it's made, or once it's waiting for approval (with a "Go to Approvals" link). */
  applied: ReactNode
  pending: ReactNode
  /** If it fails: completing "Could not ...", e.g. "delete Alice Smith"; and the message for a 403. */
  failedAction: string
  forbidden: string
  /** The modal closed after the change was made or sent for approval, e.g. to reload the list if it applied. */
  onDone?: (outcome: WriteOutcome) => void
}

// A button (e.g. a row's "Delete") that asks in a modal before making a change, makes it, and says how it went.
// For any admin write that deserves a second thought: deleting, removing access, ...
export default function ConfirmWriteButton({ label, 'aria-label': ariaLabel, onDone, ...modal }: ConfirmWriteButtonProps) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        className="btn btn-secondary btn-small"
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {label}
      </button>
      {open && (
        <ConfirmWriteModal
          {...modal}
          onClose={outcome => {
            setOpen(false)
            if (outcome) onDone?.(outcome)
          }}
        />
      )}
    </>
  )
}

type ConfirmWriteModalProps = Omit<ConfirmWriteButtonProps, 'label' | 'aria-label' | 'onDone'> & {
  /** With the outcome when the change was made (or sent for approval). */
  onClose: (outcome?: WriteOutcome) => void
}

function ConfirmWriteModal({ title, question, confirmLabel, busyLabel, tone = 'danger', run, applied, pending, failedAction, forbidden, onClose }: ConfirmWriteModalProps) {
  const change = useAdminAction<void, WriteOutcome>(admin => run(admin))
  const { state } = change
  // Reported when the modal closes, not as it happens: a reload could take the row, and this modal, away at once.
  const onModalClose = () => onClose(state.status === 'done' ? state.result : undefined)
  const asking = state.status === 'idle' || state.status === 'running'

  return (
    <Modal title={title} onClose={onModalClose}>
      {asking && <p className="message">{question}</p>}
      {state.status === 'done' && <p className="message" role="status">{state.result === 'applied' ? applied : pending}</p>}
      {state.status === 'failed' && <ApiErrorMessage error={state.error} action={failedAction} forbidden={forbidden} />}

      <div className="modal-actions">
        {asking
          ? (
            <>
              <button className="btn btn-secondary btn-small" type="button" disabled={change.running} onClick={e => closeModal(e.currentTarget)}>
                Cancel
              </button>
              <button
                className={`btn btn-${tone} btn-small`}
                type="button"
                disabled={change.running}
                onClick={() => void change.run()}
              >
                {change.running ? busyLabel : confirmLabel}
              </button>
            </>
          )
          : (
            <>
              {state.status === 'done' && state.result === 'pending-approval' && (
                <GoToApprovalsLink onFollow={e => closeModal(e.currentTarget)} />
              )}
              <button className="btn btn-primary btn-small" type="button" onClick={e => closeModal(e.currentTarget)}>
                Close
              </button>
            </>
          )}
      </div>
    </Modal>
  )
}
