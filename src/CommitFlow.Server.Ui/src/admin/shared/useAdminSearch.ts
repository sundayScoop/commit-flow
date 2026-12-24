import { useTideCloak } from '@tidecloak/react'
import type { HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { usePagedSearch, type PagedSearchOptions } from '../../hooks/usePagedSearch.ts'

/** Loads a page of search results through the admin client. */
export type AdminPageLoader<T> = (admin: HttpClient, query: string, page: PageRequest) => Promise<Page<T>>

/**
 * usePagedSearch for TideCloak's admin API: lists everything as soon as TideCloak has started.
 *
 *   const users = useAdminSearch(searchUsers)
 */
export function useAdminSearch<T>(load: AdminPageLoader<T>, options: Omit<PagedSearchOptions, 'loadInitially'> = {}) {
  const admin = useTideCloakAdmin()
  const { isInitializing } = useTideCloak()
  return usePagedSearch((query, page) => load(admin, query, page), { ...options, loadInitially: !isInitializing })
}
