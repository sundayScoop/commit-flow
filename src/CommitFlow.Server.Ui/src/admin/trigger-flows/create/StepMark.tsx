import LineIcon, { type IconName } from '../../../components/LineIcon.tsx'
import type { StepKind } from '../flow.ts'

// A kind of step's icon, the same wherever the kind is shown.
export default function StepMark({ kind }: { kind: StepKind }) {
  return (
    <span className="step-mark" aria-hidden="true">
      <LineIcon name={STEP_ICONS[kind]} />
    </span>
  )
}

const STEP_ICONS: Record<StepKind, IconName> = {
  request: 'arrow-right',
  approval: 'tick',
  execute: 'play',
}
