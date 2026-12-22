import LineIcon, { type IconName } from '../../../components/LineIcon.tsx'
import { isGate, type StepKind } from '../policyFlow.ts'

// A kind of step's mark: a small icon, or a gate's operator, in a square edged in the kind's colour (the
// step-kind-<kind> classes in app.css). The same on its card in Add a step (StepSummary) and on its box in the
// diagram (StepNode), so the two read as one. Decorative, so hidden from screen readers: the kind's
// name is always beside it.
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
