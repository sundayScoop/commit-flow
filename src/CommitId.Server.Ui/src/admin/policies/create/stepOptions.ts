import type { AddableKind } from './newStep.ts'

// How Add a step presents the kinds of step it adds (not the request, which every flow opens with): their groups, and
// what each is for. Their names are STEP_KINDS' (policyFlow.ts), and which can be added when is newStep.ts's. No React
// in here.

/** What a kind of step is for; none for a gate, whose name says it. */
export const STEP_DESCRIPTIONS: Partial<Record<AddableKind, string>> = {
  approval: 'Additional approvers required for the execution',
  execute: 'Under a specific user context',
}

/** The groups, top to bottom. One with no kinds yet is a placeholder, shown as under development */
export const STEP_GROUPS: readonly { label: string; kinds: readonly AddableKind[] }[] = [
  { label: 'Approve', kinds: ['approval', 'and', 'or'] },
  { label: 'Notify', kinds: [] },
  { label: 'Other', kinds: [] },
  { label: 'Run', kinds: ['execute'] },
]
