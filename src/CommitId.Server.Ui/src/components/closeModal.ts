/**
 * Closes the modal that `from` is in, the way Esc or the × does: onClose runs and focus goes back to whatever
 * opened it. Use it for the modal's own Cancel / Close buttons rather than unmounting it directly, which would
 * leave focus nowhere.
 */
export function closeModal(from: Element) {
  from.closest('dialog')?.close()
}
