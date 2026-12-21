/**
 * A className from the names given, skipping each `false`, so a name can be added on a condition:
 *
 *   classNames('flow-step', selected && 'is-selected')
 *
 * Undefined when there are none, so React leaves the attribute out.
 */
export function classNames(...names: (string | false)[]): string | undefined {
  return names.filter(Boolean).join(' ') || undefined
}
