import { STEP_KINDS } from '../flow.ts'
import type { AddableKind } from './newStep.ts'
import StepMark from './StepMark.tsx'
import { STEP_DESCRIPTIONS } from './stepOptions.ts'

// A kind of step's icon, name and purpose, for its card.
export default function StepSummary({ kind }: { kind: AddableKind }) {
  return (
    <>
      <StepMark kind={kind} />
      <span className="step-card-text">
        <span className="step-card-title">{STEP_KINDS[kind].label}</span>
        <span className="step-card-description">{STEP_DESCRIPTIONS[kind]}</span>
      </span>
    </>
  )
}
