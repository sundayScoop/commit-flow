import { useId, type InputHTMLAttributes, type ReactNode } from 'react'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'value' | 'onChange'> & {
  label: string
  /** Keep the label for screen readers only, where the context makes the field plain (e.g. a modal's title). */
  hideLabel?: boolean
  value: string
  /** Left out for a field shown but not edited (pass readOnly too). */
  onChange?: (value: string) => void
  /** Shown under the input and announced with it; null or undefined when the value is fine. */
  error?: string | null
  /** Shown on the same row as the input, e.g. its submit button. The error still goes under both. */
  trailing?: ReactNode
}

// A labelled text input with its error message wired up for screen readers.
// Any other input attribute (name, autoComplete, onBlur...) passes straight through.
export default function TextField({ label, hideLabel = false, value, onChange, error, trailing, ...inputProps }: TextFieldProps) {
  const id = useId()
  const errorId = `${id}-error`

  const input = (
    <input
      type="text"
      {...inputProps}
      id={id}
      value={value}
      onChange={onChange && (e => onChange(e.target.value))}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? errorId : undefined}
    />
  )

  return (
    <div className="field">
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : undefined}>{label}</label>
      {trailing ? <div className="field-row">{input}{trailing}</div> : input}
      {error && <p id={errorId} className="field-error">{error}</p>}
    </div>
  )
}
