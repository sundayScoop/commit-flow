import type { ReactNode } from 'react'
import type { PagedSearch } from '../hooks/usePagedSearch.ts'
import ApiErrorMessage from './ApiErrorMessage.tsx'
import LoadingBar from './LoadingBar.tsx'
import Pager from './Pager.tsx'

type SearchResultsProps<T> = {
  search: PagedSearch<T>
  /** Renders a page of items; called only when there is at least one. */
  children: (items: T[]) => ReactNode
  /**
   * What to show when nothing matches; `query` is '' for an unfiltered list. A string is shown as a message;
   * return elements to lay it out yourself, e.g. a message with an action.
   */
  empty: (query: string) => ReactNode
  /** For error messages, completing "Could not ...", e.g. "list repos". */
  action: string
  /** Shown when the server answers 403: say which permission is missing. */
  forbidden: string
}

// The result area under a SearchBar: the items with paging, an empty or error message, and a loading bar
// across the top while a request is out. During a load the previous page stays up, faded, until replaced.
export default function SearchResults<T>({ search, children, empty, action, forbidden }: SearchResultsProps<T>) {
  const { state, shown, loading } = search

  return (
    <div className="search-results" aria-busy={loading}>
      {loading && <LoadingBar />}

      {state.status === 'failed' && <ApiErrorMessage error={state.error} action={action} forbidden={forbidden} />}

      {shown && (
        <div className={loading ? 'search-results-stale' : undefined}>
          {shown.page.items.length === 0
            ? <EmptyMessage>{empty(shown.query)}</EmptyMessage>
            : children(shown.page.items)}

          <Pager
            pageIndex={shown.pageIndex}
            hasPrevious={search.hasPrevious}
            hasNext={search.hasNext}
            onPrevious={search.previousPage}
            onNext={search.nextPage}
            busy={loading}
          />
        </div>
      )}
    </div>
  )
}

function EmptyMessage({ children }: { children: ReactNode }) {
  return <div role="status">{typeof children === 'string' ? <p className="message">{children}</p> : children}</div>
}
