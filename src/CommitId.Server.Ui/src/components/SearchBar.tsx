import { useState, type FormEvent, type ReactNode } from 'react'
import TextField from './TextField.tsx'

type SearchBarProps = {
  label: string
  /** Keep the label for screen readers only (see TextField). */
  hideLabel?: boolean
  placeholder?: string
  /** Called with the text as typed when the user presses Search or Enter. */
  onSearch: (query: string) => void
  busy?: boolean
  /** Focus the field when it appears, e.g. in a popover just opened. */
  autoFocus?: boolean
  /** More fields, between the text field and Search, e.g. a dropdown narrowing what's searched. */
  filters?: ReactNode
}

// A search field with its button. Searches on submit, not on every keystroke.
export default function SearchBar({ label, hideLabel, placeholder, onSearch, busy = false, autoFocus, filters }: SearchBarProps) {
  const [query, setQuery] = useState('')

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    onSearch(query)
  }

  return (
    <form className="search-form" role="search" onSubmit={onSubmit}>
      <TextField
        label={label}
        hideLabel={hideLabel}
        name="search"
        type="search"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        autoFocus={autoFocus}
        value={query}
        onChange={setQuery}
      />
      {filters}
      <button className="btn btn-primary" type="submit" disabled={busy}>Search</button>
    </form>
  )
}
