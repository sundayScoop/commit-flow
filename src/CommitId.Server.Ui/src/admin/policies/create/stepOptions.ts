import type { AddableKind } from './newStep.ts'

// How Add a step groups and describes the kinds of step.

/** What a kind of step is for; none for a gate, whose name says it. */
export const STEP_DESCRIPTIONS: Partial<Record<AddableKind, string>> = {
  approval: 'Additional approvers required for the execution',
  execute: 'Actions the user requests',
}

/** The groups, top to bottom. One with no kinds yet is a placeholder, shown as under development. */
export const STEP_GROUPS: readonly { label: string; kinds: readonly AddableKind[] }[] = [
  { label: 'Approve', kinds: ['approval', 'and', 'or'] },
  { label: 'Notify', kinds: [] },
  { label: 'Other', kinds: [] },
  { label: 'Run', kinds: ['execute'] },
]
