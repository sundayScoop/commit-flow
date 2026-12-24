/** Unpacks JSON nested inside strings, at any depth, so a change request can be searched and read. */
export function unpackJson(value: unknown): unknown {
  if (typeof value === 'string') {
    const parsed = parseJsonContainer(value)
    return parsed === undefined ? value : unpackJson(parsed)
  }
  if (Array.isArray(value)) return value.map(unpackJson)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, unpackJson(item)]))
  }
  return value
}

// The object or array a string holds, or undefined when it holds anything else.
function parseJsonContainer(text: string): unknown {
  const start = text.trimStart()[0]
  if (start !== '{' && start !== '[') return undefined
  try {
    return JSON.parse(text)
  } catch {
    return undefined
  }
}
