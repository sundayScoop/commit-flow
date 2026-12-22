import { useId } from 'react'

export type RadioCard<V extends string> = {
  value: V
  title: string
  /** A line under the title saying what choosing it means. */
  description: string
  /** A short flag beside the title, e.g. "Broad access". */
  badge?: string
}

type RadioCardsProps<V extends string> = {
  label: string
  options: readonly RadioCard<V>[]
  value: V
  onChange: (value: V) => void
}

// Picks one of a few options, each explained on a card.
export default function RadioCards<V extends string>({ label, options, value, onChange }: RadioCardsProps<V>) {
  const labelId = useId()
  const name = useId()
  return (
    <div className="field" role="radiogroup" aria-labelledby={labelId}>
      <span className="field-label" id={labelId}>{label}</span>
      <div className="radio-cards">
        {options.map(option => (
          <label key={option.value} className="radio-card">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={option.value === value}
              onChange={() => onChange(option.value)}
            />
            <span>
              <span className="radio-card-title">
                {option.title}
                {option.badge && <span className="badge">{option.badge}</span>}
              </span>
              <span className="radio-card-description">{option.description}</span>
            </span>
          </label>
        ))}
      </div>
    </div>
  )
}
