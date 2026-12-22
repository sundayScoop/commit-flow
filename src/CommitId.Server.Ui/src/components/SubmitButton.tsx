import type { ReactNode } from 'react'

type SubmitButtonProps = {
  /** True while the form's action runs: the button shows busyLabel and can't be pressed. */
  busy: boolean
  /** e.g. "Adding...". */
  busyLabel: string
  children: ReactNode
}

// A form's submit button. While busy it is aria-disabled, not disabled: a disabled button drops focus out of the
// form. It doesn't stop a second submit by itself; useAction does.
export default function SubmitButton({ busy, busyLabel, children }: SubmitButtonProps) {
  return (
    <button className="btn btn-primary" type="submit" aria-disabled={busy}>
      {busy ? busyLabel : children}
    </button>
  )
}
