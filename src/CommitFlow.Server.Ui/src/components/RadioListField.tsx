import { useId, useState } from 'react'
import LineIcon from './LineIcon.tsx'

/** One option: its value, and the text shown for it. */
export type Option = { value: string; label: string }

/** Options listed together under a heading. */
export type OptionGroup = { label: string; options: readonly Option[] }

type RadioListFieldProps = {
  label: string
  /** The groups, top to bottom. Each option's value is in one group only. */
  groups: readonly OptionGroup[]
  /** The picked option's value, or '' for none. */
  value: string
  onChange: (value: string) => void
  /** The filter box's placeholder, e.g. "Filter roles". */
  filterPlaceholder: string
  /** Focus the filter box when the field appears. */
  autoFocus?: boolean
}

// Picks one option from a filtered list in groups. For several, use MultiSelectField; for a few that need
// explaining, RadioCards.
export default function RadioListField({
  label,
  groups,
  value,
  onChange,
  filterPlaceholder,
  autoFocus,
}: RadioListFieldProps) {
  const [filter, setFilter] = useState('')
  const id = useId()

  const query = filter.trim().toLowerCase()
  // The picked one stays, whatever the filter: what's picked can always be seen.
  const isShown = (option: Option) => option.value === value || option.label.toLowerCase().includes(query)
  const shown = groups
    .map(group => ({ ...group, options: group.options.filter(isShown) }))
    .filter(({ options }) => options.length > 0)

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="filter-box">
        <LineIcon name="search" />
        <input
          id={id}
          type="search"
          autoComplete="off"
          spellCheck={false}
          placeholder={filterPlaceholder}
          autoFocus={autoFocus}
          value={filter}
          onChange={event => setFilter(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') event.preventDefault() // it filters the list; it doesn't submit the form
          }}
        />
      </div>
      {shown.length > 0 ? (
        <div className="radio-list" role="radiogroup" aria-label={label}>
          {shown.map((group, i) => (
            <div key={group.label} role="group" aria-labelledby={`${id}-${i}`}>
              <span className="radio-list-heading" id={`${id}-${i}`}>{group.label}</span>
              {group.options.map(option => (
                <label key={option.value} className="radio-list-option">
                  <input
                    type="radio"
                    name={id}
                    checked={option.value === value}
                    onChange={() => onChange(option.value)}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <p className="message" role="status">Nothing matches "{filter.trim()}".</p>
      )}
    </div>
  )
}
