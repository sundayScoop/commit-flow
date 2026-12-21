import { useId, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { useOutsidePress } from '../hooks/useOutsidePress.ts'
import { countText, type Noun } from './listText.ts'

type MultiSelectFieldProps = {
  label: string
  /** What can be picked, in the order listed. Anything picked that isn't among them (e.g. while they load) comes first. */
  options: readonly string[]
  /** What is picked, in the order picked. */
  value: readonly string[]
  onChange: (value: string[]) => void
  /** What the options are, for counts and messages, e.g. { one: 'repository', many: 'repositories' }. */
  itemName: Noun
  /** True while the options are still being fetched. */
  loading?: boolean
  /** Shown under the field and announced with it; null or undefined when the value is fine. */
  error?: string | null
}

// A labelled field for picking several options from a list, styled like TextField. What's picked shows as chips,
// each with a button to remove it, then a box to type in that filters the list. The list drops down under the field:
// a checkbox per option, "Select all shown", "Clear selection" and Done. Escape or Done closes it, as does a press
// outside the field (as in Popover.tsx) or tabbing out of it.
export default function MultiSelectField({ label, options, value, onChange, itemName, loading = false, error }: MultiSelectFieldProps) {
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('')
  const root = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const id = useId()
  const listId = `${id}-list`
  const errorId = `${id}-error`

  // Every pick can be seen and undone, even one the options don't include.
  const offered = [...value.filter(picked => !options.includes(picked)), ...options]
  const query = filter.trim().toLowerCase()
  const shown = offered.filter(option => option.toLowerCase().includes(query))

  function close() {
    setOpen(false)
    setFilter('')
  }

  // Closes, and puts focus back in the filter box, where the list was opened from.
  function done() {
    close()
    input.current?.focus()
  }

  // A press outside the field closes the list, leaving focus where the press landed.
  useOutsidePress(root, open, close)

  // Tabbing out of the field closes the list. A press elsewhere has no relatedTarget: the listener above handles it.
  function onBlur(event: FocusEvent<HTMLDivElement>) {
    if (event.relatedTarget && !root.current?.contains(event.relatedTarget)) close()
  }

  // A press in the field on something that can't take focus itself (a row's name or blank space, the box's empty
  // space) leaves focus where it is. Otherwise focus would fall to a focusable wrapper around the field (the page's
  // content area takes focus, for its skip link): onBlur would read that as leaving the field and close the list
  // before the press's click reached the row. Inputs and buttons still take focus as usual.
  function onMouseDown(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target as Element).closest('input, button')) event.preventDefault()
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.preventDefault()
      done()
    }
  }

  function onFilterKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Enter') event.preventDefault() // it filters the list; it doesn't submit the form
    if (event.key === 'ArrowDown') setOpen(true)
  }

  function toggle(option: string) {
    onChange(value.includes(option) ? value.filter(picked => picked !== option) : [...value, option])
  }

  function selectAllShown() {
    onChange([...value, ...shown.filter(option => !value.includes(option))])
  }

  function emptyText(): string {
    if (loading) return `Loading ${itemName.many}...`
    return query ? `No ${itemName.many} match "${filter.trim()}".` : `There are no ${itemName.many} yet.`
  }

  return (
    <div ref={root} className="field" onKeyDown={onKeyDown} onBlur={onBlur} onMouseDown={onMouseDown}>
      <label htmlFor={id}>
        {label}
        {value.length > 0 && <span className="field-label-note"> · {value.length} selected</span>}
      </label>

      <div className="multi-select">
        {/* A press on the box's empty space goes to the filter box, as it would on a plain input. */}
        <div
          className="multi-select-box"
          onClick={() => {
            input.current?.focus()
            setOpen(true)
          }}
        >
          {value.map(item => (
            <span key={item} className="chip">
              {item}
              <button
                type="button"
                className="chip-remove"
                aria-label={`Remove ${item}`}
                onClick={event => {
                  event.stopPropagation()
                  toggle(item)
                }}
              >
                ×
              </button>
            </span>
          ))}
          <input
            ref={input}
            id={id}
            type="text"
            autoComplete="off"
            placeholder={value.length > 0 ? 'Add more...' : `Search ${itemName.many}`}
            value={filter}
            onChange={event => {
              setFilter(event.target.value)
              setOpen(true)
            }}
            onKeyDown={onFilterKeyDown}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
          <button
            type="button"
            className="multi-select-toggle"
            aria-label={`${open ? 'Hide' : 'Show'} ${itemName.many}`}
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            onClick={event => {
              event.stopPropagation()
              if (open) close()
              else setOpen(true)
            }}
          >
            <span aria-hidden="true">▾</span>
          </button>
        </div>

        {open && (
          <div id={listId} className="multi-select-panel" role="group" aria-label={label}>
            <div className="multi-select-bar">
              <span>{countText(shown.length, itemName)}</span>
              <button type="button" className="link-button" disabled={shown.length === 0} onClick={selectAllShown}>
                Select all shown
              </button>
            </div>
            {shown.length > 0 ? (
              <ul className="multi-select-options">
                {shown.map(option => (
                  <li key={option}>
                    <label className="multi-select-option">
                      <input type="checkbox" checked={value.includes(option)} onChange={() => toggle(option)} />
                      {option}
                    </label>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="multi-select-empty">{emptyText()}</p>
            )}
            <div className="multi-select-bar">
              <button type="button" className="link-button" disabled={value.length === 0} onClick={() => onChange([])}>
                Clear selection
              </button>
              <button type="button" className="btn btn-primary btn-small" onClick={done}>Done</button>
            </div>
          </div>
        )}
      </div>

      {error && <p id={errorId} className="field-error">{error}</p>}
    </div>
  )
}
