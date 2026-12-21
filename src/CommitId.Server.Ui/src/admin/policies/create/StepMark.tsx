import { isGate, type StepKind } from '../policyFlow.ts'

// A kind of step's mark: a small icon, or a gate's operator, in a square edged in the kind's colour (the
// step-kind-<kind> classes in app.css). The same on its card in Add a step (StepKindPicker) and on its box in the
// diagram (StepNode), so the two read as one. The icon is decorative, as the kind's name is always beside it; a gate's
// operator is text, read out as part of its name.
export default function StepMark({ kind }: { kind: StepKind }) {
  return <span className="step-mark">{isGate(kind) ? kind.toUpperCase() : <StepIcon kind={kind} />}</span>
}

/** The kinds of step with an icon: every kind but the gates. */
type IconKind = Exclude<StepKind, 'and' | 'or'>

const ICON_PATHS: Record<IconKind, string> = {
  request: 'M5 12h14M13 6l6 6-6 6',
  approval: 'M5 12.5l4.5 4.5L19 7.5',
  execute: 'M8 5v14l11-7z',
}

function StepIcon({ kind }: { kind: IconKind }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="square">
      <path d={ICON_PATHS[kind]} />
    </svg>
  )
}
