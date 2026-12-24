/** Names joined for a sentence: "a", "a and b", "a, b and c". */
export function listText(items: readonly string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** A noun's two forms, for counting it: { one: 'repository', many: 'repositories' }. */
export type Noun = { one: string; many: string }

/** A count with its noun: "1 repository", "3 repositories", "0 repositories". */
export function countText(count: number, noun: Noun): string {
  return `${count} ${count === 1 ? noun.one : noun.many}`
}
