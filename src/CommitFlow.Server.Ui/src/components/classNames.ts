/**
 * Joins class names, skipping each `false`:
 *
 *   classNames('flow-step', selected && 'is-selected')
 */
export function classNames(...names: (string | false)[]): string | undefined {
  return names.filter(Boolean).join(' ') || undefined
}
