import { useEffect, useEffectEvent, useRef, useState } from 'react'
import type { Page, PageRequest } from '../api/paging.ts'

/** Fetches one page of results for a search. */
export type PageLoader<T> = (query: string, page: PageRequest) => Promise<Page<T>>

/** A page of results as fetched for one search. */
export type ResultPage<T> = { query: string; pageIndex: number; page: Page<T> }

export type PagedSearchState<T> =
  | { status: 'idle' }
  /** `shown` is the page on screen when the load started, kept up until the new one replaces it. */
  | { status: 'loading'; query: string; pageIndex: number; shown: ResultPage<T> | null }
  | ({ status: 'loaded' } & ResultPage<T>)
  | { status: 'failed'; query: string; pageIndex: number; error: unknown }

export type PagedSearchOptions = {
  pageSize?: number
  /**
   * Load the first page of an empty search (the whole list) as soon as this is true, e.g. once TideCloak
   * has started. Left false, nothing loads until search() is called.
   */
  loadInitially?: boolean
}

/** What usePagedSearch returns; hand it to SearchResults. */
export type PagedSearch<T> = ReturnType<typeof usePagedSearch<T>>

/**
 * State for a searchable, paged list: run a search, move between pages, reload after a change.
 * Starting a load cancels the one still running, so results never arrive out of order.
 * The actions start a load and return at once; its outcome, error included, lands in `state`.
 */
export function usePagedSearch<T>(loadPage: PageLoader<T>, { pageSize = 20, loadInitially = false }: PagedSearchOptions = {}) {
  const [state, setState] = useState<PagedSearchState<T>>({ status: 'idle' })
  const inFlight = useRef<AbortController | null>(null)

  useEffect(() => () => inFlight.current?.abort(), []) // nothing lands after the list closes

  // When loadInitially turns true. An effect event, so the effect reruns only on that switch, not each render.
  // No "already loaded" guard: StrictMode's trial unmount aborts the first load (cleanup above), and its
  // remount must be free to start it again.
  const loadFirstPage = useEffectEvent(() => load('', 0))
  useEffect(() => {
    if (loadInitially) loadFirstPage()
  }, [loadInitially])

  function load(query: string, pageIndex: number) {
    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller

    setState(previous => ({ status: 'loading', query, pageIndex, shown: shownPage(previous) }))
    loadPage(query, { first: pageIndex * pageSize, max: pageSize, signal: controller.signal }).then(
      page => {
        if (!controller.signal.aborted) setState({ status: 'loaded', query, pageIndex, page })
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setState({ status: 'failed', query, pageIndex, error })
      },
    )
    // An aborted load (superseded by a newer one, or the list closed) never touches state: whatever came
    // back, even if it arrived just before the abort, belongs to a request nobody is waiting for.
  }

  const current = state.status === 'idle' ? { query: '', pageIndex: 0 } : state
  const shown = shownPage(state)

  return {
    state,
    loading: state.status === 'loading',
    /** The page to display: the loaded one, or while loading, the one that was on screen. */
    shown,
    /** The current search's query, as given to search() and trimmed: '' for the whole list. */
    query: current.query,
    /** Runs a new search from the first page. */
    search: (query: string) => load(query.trim(), 0),
    /** Loads the current search and page again, e.g. after adding an item. */
    reload: () => load(current.query, current.pageIndex),
    hasPrevious: shown !== null && shown.pageIndex > 0,
    hasNext: shown?.page.hasMore ?? false,
    previousPage: () => load(current.query, Math.max(0, current.pageIndex - 1)),
    nextPage: () => load(current.query, current.pageIndex + 1),
  }
}

function shownPage<T>(state: PagedSearchState<T>): ResultPage<T> | null {
  switch (state.status) {
    case 'loaded': return state
    case 'loading': return state.shown
    default: return null
  }
}
