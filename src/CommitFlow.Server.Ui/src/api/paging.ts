// Paged lists, whichever server they come from.

/** Which slice of a list to fetch. */
export type PageRequest = {
  /** Offset of the first item, counted from 0. */
  first: number
  /** Most items to return. */
  max: number
  signal?: AbortSignal
}

export type Page<T> = {
  items: T[]
  /** Items exist past this page. */
  hasMore: boolean
}

/** Cuts a page out of a whole list, for when the server can't search or page. */
export function pageOf<T>(items: readonly T[], { first, max }: PageRequest): Page<T> {
  return { items: items.slice(first, first + max), hasMore: items.length > first + max }
}
