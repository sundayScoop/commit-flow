import { useContext, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { PopoverContext } from './popoverContext.ts'

// A button that drops a small box down under itself (e.g. "Add Repo" and its form), and the box itself:
//
//   <div className="toolbar">
//     <SearchBar ... />
//     <PopoverButton label="Add Repo">
//       <AddRepoForm />            {/* renders a <PopoverForm>, or a <PopoverPanel> for anything not a form */}
//     </PopoverButton>
//   </div>
//
// The box drops down from the button's left edge, or from its right edge when that would run off the screen.
// Escape closes it, and focus goes back to the button. A press outside the box closes it too, leaving focus
// wherever the press landed.

/** Which edge of the button the box lines up with. */
type Align = 'start' | 'end'

type PopoverButtonProps = {
  /** The button's text, e.g. "Add Repo". */
  label: string
  /** The popover: shown only while open, so its state starts afresh each time. */
  children: ReactNode
}

export function PopoverButton({ label, children }: PopoverButtonProps) {
  const [open, setOpen] = useState(false)
  const [align, setAlign] = useState<Align>('start')
  const button = useRef<HTMLButtonElement>(null)
  const anchor = useRef<HTMLDivElement>(null)
  const id = useId()

  // Before the box is painted: open it from the button's left edge if it fits on screen that way, else from the right.
  useLayoutEffect(() => {
    if (!open || !button.current) return
    const boxWidth = document.getElementById(id)?.offsetWidth ?? 0
    const fitsFromLeft = button.current.getBoundingClientRect().left + boxWidth <= document.documentElement.clientWidth
    setAlign(fitsFromLeft ? 'start' : 'end')
  }, [open, id])

  // A press outside the anchor closes the box, like Escape does — but without taking focus back: the press was
  // meant for wherever it landed. The button is inside the anchor, so clicking it still toggles the box.
  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (anchor.current && !anchor.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  function close() {
    setOpen(false)
    button.current?.focus() // back where the user opened it from
  }

  // The anchor holds the button and the box, so the box is placed against the button (see .popover-anchor).
  return (
    <div ref={anchor} className="popover-anchor" data-align={align}>
      <button
        ref={button}
        className="btn btn-secondary"
        type="button"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(current => !current)}
      >
        {label}
      </button>
      {open && <PopoverContext value={{ id, close }}>{children}</PopoverContext>}
    </div>
  )
}

type PopoverBoxProps = {
  /** Accessible name, e.g. "Add repo". */
  label: string
  children: ReactNode
  /**
   * How the last submit went (e.g. a WriteOutcomeMessage), set off below a line. Shown only when it renders
   * something, so pass it whatever the state.
   */
  result?: ReactNode
}

/** A popover that is a form. Submitting (a submit button, or Enter in a field) calls onSubmit; the page doesn't reload. */
export function PopoverForm({ label, children, result, onSubmit }: PopoverBoxProps & { onSubmit: () => void }) {
  const { id, onKeyDown } = usePopoverBox()

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSubmit()
  }

  return (
    <form id={id} className="popover" aria-label={label} noValidate onSubmit={submit} onKeyDown={onKeyDown}>
      {children}
      <PopoverResult>{result}</PopoverResult>
    </form>
  )
}

/** A popover that isn't a single form, e.g. a search with an Add button per result. */
export function PopoverPanel({ label, children, result }: PopoverBoxProps) {
  const { id, onKeyDown } = usePopoverBox()
  return (
    <div id={id} className="popover" role="group" aria-label={label} onKeyDown={onKeyDown}>
      {children}
      <PopoverResult>{result}</PopoverResult>
    </div>
  )
}

// Hidden by CSS (:empty) when the result renders nothing.
function PopoverResult({ children }: { children: ReactNode }) {
  return <div className="popover-result">{children}</div>
}

// The id the PopoverButton points at, and Escape to close. Outside a PopoverButton: no id, and Escape does nothing.
function usePopoverBox() {
  const popover = useContext(PopoverContext)
  return {
    id: popover?.id,
    onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') popover?.close()
    },
  }
}
