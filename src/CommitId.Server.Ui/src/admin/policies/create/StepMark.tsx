import LineIcon, { type IconName } from '../../../components/LineIcon.tsx'
import { isGate, type StepKind } from '../policyFlow.ts'

// A kind of step's icon, or a gate's operator, the same wherever the kind is shown.
export default function StepMark({ kind }: { kind: StepKind }) {
  return (
    <span className="step-mark" aria-hidden="true">
      {isGate(kind) ? kind.toUpperCase() : <LineIcon name={STEP_ICONS[kind]} />}
    </span>
  )
}

/** The kinds of step with an icon: every kind but the gates. */
type IconKind = Exclude<StepKind, 'and' | 'or'>

const STEP_ICONS: Record<IconKind, IconName> = {
  request: 'arrow-right',
  approval: 'tick',
  execute: 'play',
}
