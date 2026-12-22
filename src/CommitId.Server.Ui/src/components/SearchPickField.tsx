import { useId, useState } from 'react'
import { countText, type Noun } from './listText.ts'

export type PickOption = {
  /** The option's name, unique among the options: what's searched, and what picking it gives. */
  name: string
  /** A line under the name telling it apart, e.g. where a role applies. */
  note?: string
}

type SearchPickFieldProps = {
  label: string
  /** What can be picked, in the order listed. */
  options: readonly PickOption[]
  /** The picked option's name, or '' for none. */
  value: string
  onChange: (name: string) => void
  /** What the options are, for messages, e.g. { one: 'role', many: 'roles' }. */
  itemName: Noun
  /** True while the options are still being fetched. */
  loading?: boolean
  /** Focus the search box when the field appears. */
  autoFocus?: boolean
}

// A labelled field for picking one option by searching for it. Only the search box shows at first; typing lists the
// options that match. Picking one closes the search, and the pick stands in its place, with Change to search again. To
// pick several, use MultiSelectField.
export default function SearchPickField({ label, options, value, onChange, itemName, loading = false, autoFocus }: SearchPickFieldProps) {
  const [filter, setFilter] = useState('')
  // Set by Change: the search box it brings back takes the focus, or it would be lost.
  const [changing, setChanging] = useState(false)
  const id = useId()

  const query = filter.trim().toLowerCase()
  const matches = query ? options.filter(({ name }) => name.toLowerCase().includes(query)) : []

  function pick(name: string) {
    setFilter('')
    onChange(name)
  }

  function change() {
    setChanging(true)
    onChange('')
  }

  function resultText(): string {
    if (!query) return ''
    if (loading) return `Loading ${itemName.many}...`
    return matches.length > 0 ? countText(matches.length, itemName) : `No ${itemName.many} match "${filter.trim()}".`
  }

  if (value) {
    return (
      <div className="field" role="group" aria-labelledby={id}>
        <span className="field-label" id={id}>{label}</span>
        <div className="search-pick-picked">
          <OptionText option={options.find(({ name }) => name === value) ?? { name: value }} />
          <button type="button" className="link-button" aria-label={`Change ${value}`} autoFocus onClick={change}>Change</button>
        </div>
      </div>
    )
  }
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={`Search ${itemName.many}`}
        autoFocus={autoFocus || changing}
        value={filter}
        onChange={event => setFilter(event.target.value)}
        onKeyDown={event => {
          if (event.key === 'Enter') event.preventDefault() // it searches; it doesn't submit the form
        }}
      />
      {matches.length > 0 && (
        <ul className="option-list search-pick-list" aria-label={`Matching ${itemName.many}`}>
          {matches.map(option => (
            <li key={option.name}>
              <button type="button" className="option-row" onClick={() => pick(option.name)}>
                <OptionText option={option} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* Always in the page, so a screen reader hears each search's result; on screen, a list that's there says it. */}
      <p className={matches.length > 0 ? 'visually-hidden' : 'search-pick-status'} role="status">{resultText()}</p>
    </div>
  )
}

function OptionText({ option: { name, note } }: { option: PickOption }) {
  return (
    <span className="option-text">
      {name}
      {note && <span className="option-note">{note}</span>}
    </span>
  )
}
