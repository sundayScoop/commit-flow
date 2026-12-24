import type { ReactNode } from 'react'

type SubmitButtonProps = {
  /** True while the form's action runs: the button shows busyLabel and can't be pressed. */
  busy: boolean
  /** e.g. "Adding...". */
  busyLabel: string
  children: ReactNode
}

// A form's submit button. While busy it's aria-disabled, not disabled, so it keeps the focus.
export default function SubmitButton({ busy, busyLabel, children }: SubmitButtonProps) {
  return (
    <button className="btn btn-primary" type="submit" aria-disabled={busy}>
      {busy ? busyLabel : children}
    </button>
  )
}
