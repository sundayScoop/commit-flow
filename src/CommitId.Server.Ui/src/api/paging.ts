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
