import { useId } from 'react'
import LineIcon from '../../../components/LineIcon.tsx'
import { needsRole } from '../policyFlow.ts'
import type { AddableKind } from './newStep.ts'
import { STEP_GROUPS } from './stepOptions.ts'
import StepSummary from './StepSummary.tsx'

type StepKindPickerProps = {
  /** Why a kind can't be added now, read out with its button (which is greyed); null when it can. */
  unavailableReason: (kind: AddableKind) => string | null
  onPick: (kind: AddableKind) => void
  /** The kind whose button takes the focus as the buttons appear; null for none. */
  autoFocusKind: AddableKind | null
}

// Add a step's buttons, one per kind of step, in groups (stepOptions.ts).
export default function StepKindPicker({ unavailableReason, onPick, autoFocusKind }: StepKindPickerProps) {
  const headingId = useId()

  return (
    <section className="flow-panel" aria-labelledby={headingId}>
      <h2 id={headingId} className="flow-panel-title">Add a step</h2>
      <div className="step-picker">
        {STEP_GROUPS.map(group => (
          <fieldset key={group.label} className="step-picker-group">
            <legend className="step-picker-legend">{group.label}</legend>
            {group.kinds.length === 0 && <p className="message">Under development</p>}
            <div className="step-picker-options">
              {group.kinds.map(kind => (
                <StepKindButton
                  key={kind}
                  kind={kind}
                  unavailable={unavailableReason(kind)}
                  onClick={() => onPick(kind)}
                  autoFocus={kind === autoFocusKind}
                />
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </section>
  )
}

type StepKindButtonProps = {
  kind: AddableKind
  /** Why it can't be added now; null when it can. */
  unavailable: string | null
  onClick: () => void
  autoFocus: boolean
}

// Ends in an arrow when it opens the step's form, or a plus when it adds the step at once. aria-disabled, not disabled,
// so it keeps the focus when adding its step is what makes it unavailable (Execute).
function StepKindButton({ kind, unavailable, onClick, autoFocus }: StepKindButtonProps) {
  return (
    <button
      className={`step-card step-kind-${kind}`}
      type="button"
      aria-disabled={unavailable !== null}
      onClick={unavailable === null ? onClick : undefined}
      autoFocus={autoFocus}
    >
      <StepSummary kind={kind} />
      {/* The greyed button says enough on screen; a screen reader hears why it's unavailable. */}
      {unavailable && <span className="visually-hidden">{unavailable}</span>}
      <LineIcon path={needsRole(kind) ? 'M9 6l6 6-6 6' : 'M12 5v14M5 12h14'} />
    </button>
  )
}
