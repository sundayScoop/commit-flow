import { useTideCloak } from '@tidecloak/react'
import type { HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import { useHttpClient } from '../../api/useHttpClient.ts'
import { usePagedSearch, type PagedSearchOptions } from '../../hooks/usePagedSearch.ts'

/** Loads a page of search results from CommitFlow.Server. */
export type ServerPageLoader<T> = (server: HttpClient, query: string, page: PageRequest) => Promise<Page<T>>

/**
 * usePagedSearch for CommitFlow.Server: lists everything as soon as TideCloak has started.
 *
 *   const triggerFlows = useServerSearch(searchTriggerFlows)
 */
export function useServerSearch<T>(load: ServerPageLoader<T>, options: Omit<PagedSearchOptions, 'loadInitially'> = {}) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  return usePagedSearch((query, page) => load(server, query, page), { ...options, loadInitially: !isInitializing })
}
