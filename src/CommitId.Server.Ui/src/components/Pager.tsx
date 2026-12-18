type PagerProps = {
  /** Zero-based; shown as "Page 1" for 0. */
  pageIndex: number
  hasPrevious: boolean
  hasNext: boolean
  onPrevious: () => void
  onNext: () => void
  /** Disables both buttons, e.g. while a page loads. */
  busy?: boolean
}

// Previous / Next paging for lists with no total count. Renders nothing when everything fits on one page.
export default function Pager({ pageIndex, hasPrevious, hasNext, onPrevious, onNext, busy = false }: PagerProps) {
  if (!hasPrevious && !hasNext) return null

  return (
    <nav className="pager" aria-label="Pages">
      <button className="btn btn-secondary" type="button" onClick={onPrevious} disabled={busy || !hasPrevious}>
        Previous
      </button>
      <span className="pager-page" aria-current="page">Page {pageIndex + 1}</span>
      <button className="btn btn-secondary" type="button" onClick={onNext} disabled={busy || !hasNext}>
        Next
      </button>
    </nav>
  )
}
