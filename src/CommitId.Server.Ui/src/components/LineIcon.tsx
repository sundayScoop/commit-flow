// The app's icons, each one SVG path on a 24 by 24 grid. To add one, add its path here.
const ICON_PATHS = {
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  'chevron-left': 'M15 6l-6 6 6 6',
  'chevron-right': 'M9 6l6 6-6 6',
  play: 'M8 5v14l11-7z',
  plus: 'M12 5v14M5 12h14',
  search: 'M16 10.5a5.5 5.5 0 1 1-11 0a5.5 5.5 0 1 1 11 0M14.5 14.5L20 20',
  tick: 'M5 12.5l4.5 4.5L19 7.5',
}

export type IconName = keyof typeof ICON_PATHS

// A square line icon, in the colour of the text around it and sized by CSS. Decorative, so hidden from screen readers:
// the words beside it say it all.
export default function LineIcon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square">
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}
