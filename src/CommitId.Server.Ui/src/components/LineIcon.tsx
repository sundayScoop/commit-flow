// The app's icons, each one SVG path on a 24 by 24 grid. To add one, add its path here.
const ICON_PATHS = {
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',
  'chevron-down': 'M6 9l6 6 6-6',
  'chevron-left': 'M15 6l-6 6 6 6',
  'chevron-right': 'M9 6l6 6-6 6',
  disconnect: 'M3 12h5M16 12h5M9 8l6 8M15 8l-6 8',
  play: 'M8 5v14l11-7z',
  plus: 'M12 5v14M5 12h14',
  search: 'M16 10.5a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0M14.5 14.5L20 20',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
}

export type IconName = keyof typeof ICON_PATHS

// One of the app's icons. Decorative, so hidden from screen readers.
export default function LineIcon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square">
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
