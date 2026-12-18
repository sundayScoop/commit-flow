import { useEffect, useRef, type ComponentType } from 'react'
import { replaceLocationHash, useLocationHash } from '../hooks/useLocationHash.ts'
import { tabId } from './tabIds.ts'
import Tabs from './Tabs.tsx'

/** One tab of a SectionTabs page. `Props` is what every section of that page is given, e.g. { repoName }. */
export type Section<Props extends object = object> = {
  /** Stable id: the URL hash that opens it (/page#id), and part of element ids. Keep it unchanged once shipped. */
  id: string
  /** Tab label, also the section's heading. */
  label: string
  /** The section's content. Leave it out to show only the heading, e.g. for a section not built yet. */
  Component?: ComponentType<Props>
  /**
   * Shown on the tab after its label, e.g. a count; renders nothing when there is nothing to show. Mounted with
   * the page, whichever tab is open, so it can keep itself up to date.
   */
  Badge?: ComponentType<Props>
  /** 'end' shows the tab apart from the others, at the far right of the strip. */
  placement?: 'start' | 'end'
}

type SectionTabsProps<Props extends object> = {
  /** Accessible name for the tab strip, e.g. "Admin sections". */
  label: string
  /** The tabs, in display order; the first opens when the URL names none. */
  sections: readonly Section<Props>[]
  /** Given to every section's Component and Badge. */
  props: Props
}

// A page's sections as tabs, one per entry in `sections`, each under its own heading. The open tab lives in the URL
// hash (/admin-dashboard#users), so it survives a reload and can be linked to: a plain <a href="#users">, or
// "/admin-dashboard#users" from the page itself, switches tab in place.
export default function SectionTabs<Props extends object>({ label, sections, props }: SectionTabsProps<Props>) {
  const hash = useLocationHash()
  const selectedId = sections.some(section => section.id === hash) ? hash : sections[0].id

  // A link that switched tab was inside the tab that just closed, so focus went with it: put it on the new tab,
  // rather than leave keyboard users at the top of the page. (Not on first render: that would take focus on load.)
  const shownId = useRef(selectedId)
  useEffect(() => {
    if (shownId.current === selectedId) return
    shownId.current = selectedId
    if (!document.activeElement || document.activeElement === document.body) {
      document.getElementById(tabId(selectedId))?.focus()
    }
  }, [selectedId])

  const items = sections.map(({ id, label: sectionLabel, Component, Badge, placement }) => ({
    id,
    label: sectionLabel,
    placement,
    badge: Badge && <Badge {...props} />,
    content: (
      <>
        <h2 className="section-title">{sectionLabel}</h2>
        {Component && <Component {...props} />}
      </>
    ),
  }))

  return <Tabs label={label} items={items} selectedId={selectedId} onSelect={replaceLocationHash} />
}
