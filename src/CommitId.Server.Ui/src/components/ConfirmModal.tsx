import type { ReactNode } from 'react'
import { closeModal } from './closeModal.ts'
import Modal from './Modal.tsx'

type ConfirmModalProps = {
  /** e.g. "Delete developer?". */
  title: string
  /** What will happen, said before anything is done. */
  question: ReactNode
  /** The confirming button's text, e.g. "Delete role". */
  confirmLabel: string
  /** 'danger' makes the confirming button red, for something that can't be undone. */
  tone?: 'primary' | 'danger'
  /** The confirming button was pressed: the caller makes the change. The modal then closes itself. */
  onConfirm: () => void
  /** The modal closed, confirmed or not: the caller stops rendering it. */
  onClose: () => void
}

// A modal that asks before something is done: what will happen, Cancel, and the confirming button. It only asks;
// the caller does the thing and shows how it went. (ConfirmWriteButton asks and does, for a single write.)
export default function ConfirmModal({ title, question, confirmLabel, tone = 'primary', onConfirm, onClose }: ConfirmModalProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <p className="message">{question}</p>
      <div className="modal-actions">
        <button className="btn btn-secondary" type="button" onClick={e => closeModal(e.currentTarget)}>
          Cancel
        </button>
        <button
          className={`btn btn-${tone}`}
          type="button"
          onClick={e => {
            onConfirm()
            closeModal(e.currentTarget)
          }}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  )
}
