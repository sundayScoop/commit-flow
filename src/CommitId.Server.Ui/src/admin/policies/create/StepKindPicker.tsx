import { useId } from 'react'
import LineIcon from '../../../components/LineIcon.tsx'
import { needsRole } from '../policyFlow.ts'
import type { AddableKind } from './newStep.ts'
import { STEP_GROUPS } from './stepOptions.ts'
import StepSummary from './StepSummary.tsx'

type StepKindPickerProps = {
  /** Whether a kind can be added now; one that can't isn't shown. */
  canAdd: (kind: AddableKind) => boolean
  onPick: (kind: AddableKind) => void
  /** The kind whose button takes the focus as the buttons appear; null for none. */
  autoFocusKind: AddableKind | null
}

// Add a step's buttons, one per kind of step that can be added now, in groups (stepOptions.ts). A group with none to
// show is left out, except a placeholder (one with no kinds yet), which says it's under development.
export default function StepKindPicker({ canAdd, onPick, autoFocusKind }: StepKindPickerProps) {
  const headingId = useId()
  const groups = STEP_GROUPS
    .map(({ label, kinds }) => ({ label, kinds: kinds.filter(canAdd), placeholder: kinds.length === 0 }))
    .filter(({ kinds, placeholder }) => placeholder || kinds.length > 0)

  return (
    <section className="flow-panel" aria-labelledby={headingId}>
      <h2 id={headingId} className="flow-panel-title">Add a step</h2>
      <div className="step-picker">
        {groups.map(group => (
          <fieldset key={group.label} className="step-picker-group">
            <legend className="step-picker-legend">{group.label}</legend>
            {group.placeholder ? (
              <p className="message">Under development</p>
            ) : (
              <div className="step-picker-options">
                {group.kinds.map(kind => (
                  <StepKindButton
                    key={kind}
                    kind={kind}
                    onClick={() => onPick(kind)}
                    autoFocus={kind === autoFocusKind}
                  />
                ))}
              </div>
            )}
          </fieldset>
        ))}
      </div>
    </section>
  )
}

type StepKindButtonProps = {
  kind: AddableKind
  onClick: () => void
  autoFocus: boolean
}

// Ends in an arrow when it opens the step's form, or a plus when it adds the step at once.
function StepKindButton({ kind, onClick, autoFocus }: StepKindButtonProps) {
  return (
    <button className={`step-card step-kind-${kind}`} type="button" onClick={onClick} autoFocus={autoFocus}>
      <StepSummary kind={kind} />
      <LineIcon name={needsRole(kind) ? 'chevron-right' : 'plus'} />
    </button>
  )
}
