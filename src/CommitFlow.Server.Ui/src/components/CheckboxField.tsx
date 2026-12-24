import { useId, type ReactNode } from 'react'

type CheckboxFieldProps = {
  /** Beside the box. May contain links. */
  label: ReactNode
  value: boolean
  onChange: (value: boolean) => void
  /** Shown under the box and announced with it; null or undefined when the value is fine. */
  error?: string | null
}

// A labelled checkbox with its error message. Takes the props of useForm's field(), as TextField does.
export default function CheckboxField({ label, value, onChange, error }: CheckboxFieldProps) {
  const errorId = useId()

  return (
    <div className="field">
      <label className="checkbox-label">
        <input
          type="checkbox"
          checked={value}
          onChange={e => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
        />
        <span>{label}</span>
      </label>
      {error && <p id={errorId} className="field-error">{error}</p>}
    </div>
  )
}
