import type { HttpClient, QueryParams } from '../httpClient.ts'
import type { Page, PageRequest } from '../paging.ts'

/**
 * GETs one page of a TideCloak list. Its list endpoints page with `first` (offset) and `max` (limit) and
 * mostly have no count, so this asks for one item more than `max`: whether it comes back says if there is
 * a next page.
 */
export async function getPage<T>(
  admin: HttpClient,
  path: string,
  query: QueryParams,
  { first, max, signal }: PageRequest,
): Promise<Page<T>> {
  const items = await admin.get<T[]>(path, { query: { ...query, first, max: max + 1 }, signal })
  return { items: items.slice(0, max), hasMore: items.length > max }
}
