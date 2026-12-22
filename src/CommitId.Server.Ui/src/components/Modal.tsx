import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type ModalProps = {
  title: string
  /** The modal was closed: the caller stops rendering it. */
  onClose: () => void
  children: ReactNode
}

// A modal dialog, open for as long as it is rendered. Built on the browser's <dialog>, which handles focus and Esc.
//
// Its own buttons should close it with closeModal().
export default function Modal({ title, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // The content mounts once the dialog is open, or autoFocus would do nothing.
  const [opened, setOpened] = useState(false)

  // No cleanup that closes it: StrictMode would run it and shut the modal as it opens.
  useLayoutEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal()
    // oxlint-disable-next-line react/set-state-in-effect -- the second render is the point: the content mounts once the browser has opened the dialog
    setOpened(true)
  }, [])

  // A click on the backdrop lands on the <dialog> itself; clicks inside land on its content.
  function onClick(e: MouseEvent<HTMLDialogElement>) {
    if (e.target === e.currentTarget) e.currentTarget.close()
  }

  return createPortal(
    <dialog ref={dialog} className="modal" aria-labelledby={titleId} onClose={onClose} onClick={onClick}>
      <div className="modal-content">
        <div className="modal-header">
          <h2 id={titleId} className="modal-title">{title}</h2>
          <button className="modal-close" type="button" aria-label="Close" onClick={() => dialog.current?.close()}>
            &times;
          </button>
        </div>
        {opened && children}
      </div>
    </dialog>,
    document.body,
  )
}
