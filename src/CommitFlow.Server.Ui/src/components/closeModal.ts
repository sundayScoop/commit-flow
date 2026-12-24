/** Closes the modal that `from` is in. Use it for a modal's own buttons, so the focus returns to whatever opened it. */
export function closeModal(from: Element) {
  from.closest('dialog')?.close()
}
