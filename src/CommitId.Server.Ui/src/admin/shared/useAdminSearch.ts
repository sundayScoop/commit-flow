import { useTideCloak } from '@tidecloak/react'
import type { HttpClient } from '../../api/httpClient.ts'
import type { Page, PageRequest } from '../../api/paging.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { usePagedSearch, type PagedSearchOptions } from '../../hooks/usePagedSearch.ts'

/**
 * usePagedSearch over TideCloak's admin API, listing everything as soon as TideCloak has started (signed out, that
 * shows the sign-in prompt). `load` is given the admin client first, so an api/ search that takes
 * (admin, query, page) fits as it is. Hand the result to SearchBar and SearchResults.
 *
 *   const users = useAdminSearch(searchUsers)
 */
export function useAdminSearch<T>(
  load: (admin: HttpClient, query: string, page: PageRequest) => Promise<Page<T>>,
  options: Omit<PagedSearchOptions, 'loadInitially'> = {},
) {
  const admin = useTideCloakAdmin()
  const { isInitializing } = useTideCloak()
  return usePagedSearch((query, page) => load(admin, query, page), { ...options, loadInitially: !isInitializing })
}
