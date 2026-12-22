import { STEP_KINDS } from '../policyFlow.ts'
import type { AddableKind } from './newStep.ts'
import StepMark from './StepMark.tsx'
import { STEP_DESCRIPTIONS } from './stepOptions.ts'

// What a kind of step's card says: its mark, its name, and what it's for. The same on its button in Add a step
// (StepKindPicker) and above its form (RoleStepForm), so the one reads as having opened the other.
export default function StepSummary({ kind }: { kind: AddableKind }) {
  const description = STEP_DESCRIPTIONS[kind]
  return (
    <>
      <StepMark kind={kind} />
      <span className="step-card-text">
        <span className="step-card-title">{STEP_KINDS[kind].label}</span>
        {description && <span className="step-card-description">{description}</span>}
      </span>
    </>
  )
}
