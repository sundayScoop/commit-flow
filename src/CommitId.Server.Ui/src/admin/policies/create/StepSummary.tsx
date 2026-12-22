import { STEP_KINDS } from '../policyFlow.ts'
import type { AddableKind } from './newStep.ts'
import StepMark from './StepMark.tsx'
import { STEP_DESCRIPTIONS } from './stepOptions.ts'

// A kind of step's icon, name and purpose, for its card.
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
