import { useEffect, useRef, type ComponentType } from 'react'
import { replaceLocationHash, useLocationHash } from '../hooks/useLocationHash.ts'
import { tabId } from './tabIds.ts'
import Tabs from './Tabs.tsx'

/** One tab of a SectionTabs page. `Props` is what every tab is given. */
export type Section<Props extends object = object> = {
  /** Stable id: the URL hash that opens it (/page#id), and part of element ids. */
  id: string
  /** Tab label. The tab is the section's heading. */
  label: string
  /** The section's content. */
  Component: ComponentType<Props>
  /** Shown after the label, e.g. a count. Mounted even while its tab is closed. */
  Badge?: ComponentType<Props>
}

type SectionTabsProps<Props extends object> = {
  /** Accessible name for the tab strip, e.g. "Access sections". */
  label: string
  /** The tabs, in display order; the first opens when the URL names none. */
  sections: readonly Section<Props>[]
  /** Given to every section's Component and Badge. */
  props: Props
}


export default function SectionTabs<Props extends object>({ label, sections, props }: SectionTabsProps<Props>) {
  const hash = useLocationHash()
  const selectedId = sections.some(section => section.id === hash) ? hash : sections[0].id

  // A link inside the closing tab takes the focus with it, so move the focus to the new tab.
  const shownId = useRef(selectedId)
  useEffect(() => {
    if (shownId.current === selectedId) return
    shownId.current = selectedId
    if (!document.activeElement || document.activeElement === document.body) {
      document.getElementById(tabId(selectedId))?.focus()
    }
  }, [selectedId])

  const items = sections.map(({ id, label: sectionLabel, Component, Badge }) => ({
    id,
    label: sectionLabel,
    badge: Badge && <Badge {...props} />,
    content: <Component {...props} />,
  }))

  return <Tabs label={label} items={items} selectedId={selectedId} onSelect={replaceLocationHash} />
}
