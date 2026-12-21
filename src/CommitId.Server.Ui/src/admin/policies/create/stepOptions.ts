import type { StepKind } from '../policyFlow.ts'

// The Add a step form's cards (StepKindPicker.tsx): one per kind of step, in groups in the order a flow runs, with
// what each is for. Words only: which can be added when is newStep.ts's. No React in here.

export type StepOption = {
  title: string
  /** What the step is for; none for a gate, whose title says it. */
  description?: string
  /** The Add button's words while it is picked. */
  addLabel: string
}

export const STEP_OPTIONS: Record<StepKind, StepOption> = {
  request: { title: 'Request', description: 'Represents an incoming user request', addLabel: 'Add request step' },
  approval: { title: 'Approval', description: 'Additional approvers required for the execution', addLabel: 'Add approval step' },
  and: { title: 'Gate', addLabel: 'Add AND gate' },
  or: { title: 'Gate', addLabel: 'Add OR gate' },
  execute: { title: 'Execute', description: 'Under a specific user context', addLabel: 'Add execute step' },
}

/** The cards' groups, top to bottom. */
export const STEP_OPTION_GROUPS: readonly { label: string; kinds: readonly StepKind[] }[] = [
  { label: 'Start', kinds: ['request'] },
  { label: 'Approve', kinds: ['approval', 'and', 'or'] },
  { label: 'Run', kinds: ['execute'] },
]
