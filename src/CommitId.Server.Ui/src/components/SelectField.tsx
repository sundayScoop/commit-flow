import { useId, type SelectHTMLAttributes } from 'react'

export type SelectOption<V extends string> = { value: V; label: string }

type SelectFieldProps<V extends string> = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id' | 'value' | 'onChange'> & {
  label: string
  value: V
  options: readonly SelectOption<V>[]
  onChange: (value: V) => void
  /** Shown under the dropdown and announced with it; null or undefined when the value is fine. */
  error?: string | null
}

// A labelled dropdown, styled like TextField. Typed by its values, so onChange gets one of them, not any string.
// Any other select attribute (name, disabled...) passes straight through.
export default function SelectField<V extends string>({ label, value, options, onChange, error, ...selectProps }: SelectFieldProps<V>) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <select
        {...selectProps}
        id={id}
        value={value}
        // Safe: the only values on offer are the options'.
        onChange={e => onChange(e.target.value as V)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
      >
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error && <p id={errorId} className="field-error">{error}</p>}
    </div>
  )
}
