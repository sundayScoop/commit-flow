import { useId, useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type ModalProps = {
  title: string
  /** The modal was closed (Esc, the close button or a click outside it): the caller stops rendering it. */
  onClose: () => void
  children: ReactNode
}

// A modal dialog: render it to open it, stop rendering it to close it. Built on the browser's own <dialog>
// (showModal), which keeps focus inside, makes the page behind it inert, closes on Esc, and puts focus back on
// whatever opened it. Its own buttons close it with closeModal (closeModal.ts).
// Rendered at the end of <body> (a portal), so it looks the same wherever it's opened from: inside a table cell it
// would otherwise inherit the cell's text styles (e.g. a row-actions cell's nowrap).
export default function Modal({ title, onClose, children }: ModalProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  // The content mounts once the dialog is open, so a field in it with autoFocus gets the focus: React focuses it as
  // it mounts, which does nothing inside a closed dialog, and opening one moves focus to its first button (the ×).
  const [opened, setOpened] = useState(false)

  // A layout effect, so the content is in before the first paint. No cleanup that closes it: StrictMode runs
  // cleanups on purpose, and closing fires onClose, which would shut the modal as it opens. Taking the <dialog> out
  // of the page when the caller stops rendering it is what closes it.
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
