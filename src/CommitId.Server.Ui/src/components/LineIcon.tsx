// A square line icon from one SVG path on a 24 by 24 grid, in the colour of the text around it and sized by CSS.
// Decorative, so hidden from screen readers: the words beside it say it all.
export default function LineIcon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square">
      <path d={path} />
    </svg>
  )
}
