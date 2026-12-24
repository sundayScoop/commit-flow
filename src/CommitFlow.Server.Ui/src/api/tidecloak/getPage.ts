import type { HttpClient, QueryParams } from '../httpClient.ts'
import type { Page, PageRequest } from '../paging.ts'

/** Gets one page of a TideCloak list. There's no total count, so it asks for one extra item to see if there's more. */
export async function getPage<T>(
  admin: HttpClient,
  path: string,
  query: QueryParams,
  { first, max, signal }: PageRequest,
): Promise<Page<T>> {
  const items = await admin.get<T[]>(path, { query: { ...query, first, max: max + 1 }, signal })
  return { items: items.slice(0, max), hasMore: items.length > max }
}
