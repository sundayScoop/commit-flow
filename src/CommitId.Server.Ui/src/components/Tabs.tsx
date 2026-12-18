import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { panelId, tabId } from './tabIds.ts'

export type TabItem<Id extends string> = {
  id: Id
  label: string
  /** Shown in the tab after the label, e.g. a count. Becomes part of the tab's accessible name. */
  badge?: ReactNode
  content: ReactNode
  /** 'end' sets the tab apart at the far end of the strip, for one that is not a regular section. */
  placement?: 'start' | 'end'
}

type TabsProps<Id extends string> = {
  /** Accessible name for the tab strip, e.g. "Admin sections". */
  label: string
  items: readonly TabItem<Id>[]
  selectedId: Id
  onSelect: (id: Id) => void
}

// Accessible tabs (WAI-ARIA tabs pattern, automatic activation): arrow keys, Home and End move between
// tabs and select them; only the selected panel is rendered.
// Controlled: the caller owns the selected id, so it can keep it in state, the URL, or anywhere else.
export default function Tabs<Id extends string>({ label, items: given, selectedId, onSelect }: TabsProps<Id>) {
  const tabRefs = useRef(new Map<Id, HTMLButtonElement>())
  // End tabs go last, so arrow keys move through the tabs in the order they are shown.
  const items = [...given.filter(item => item.placement !== 'end'), ...given.filter(item => item.placement === 'end')]
  const selected = items.find(item => item.id === selectedId) ?? items[0]

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const target = neighbourIndex(e.key, items.indexOf(selected), items.length)
    if (target === null) return
    e.preventDefault()
    const id = items[target].id
    onSelect(id)
    tabRefs.current.get(id)?.focus()
  }

  return (
    <>
      <div className="tabs" role="tablist" aria-label={label} onKeyDown={onKeyDown}>
        {items.map(item => {
          const isSelected = item.id === selected.id
          return (
            <button
              key={item.id}
              ref={el => { if (el) tabRefs.current.set(item.id, el); else tabRefs.current.delete(item.id) }}
              id={tabId(item.id)}
              className={item.placement === 'end' ? 'tab tab-end' : 'tab'}
              type="button"
              role="tab"
              aria-selected={isSelected}
              aria-controls={panelId(item.id)}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSelect(item.id)}
            >
              {item.label}
              {item.badge}
            </button>
          )
        })}
      </div>

      <div id={panelId(selected.id)} className="tab-panel" role="tabpanel" aria-labelledby={tabId(selected.id)}>
        {selected.content}
      </div>
    </>
  )
}


// The tab a key moves to, wrapping at both ends; null for keys the tab strip does not handle.
function neighbourIndex(key: string, current: number, count: number): number | null {
  switch (key) {
    case 'ArrowRight': return (current + 1) % count
    case 'ArrowLeft': return (current - 1 + count) % count
    case 'Home': return 0
    case 'End': return count - 1
    default: return null
  }
}
