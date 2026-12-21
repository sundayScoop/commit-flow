import { useId } from 'react'
import { classNames } from '../../../components/classNames.ts'
import { isGate } from '../policyFlow.ts'
import type { AddableKind } from './newStep.ts'
import StepMark from './StepMark.tsx'
import { STEP_OPTION_GROUPS, STEP_OPTIONS } from './stepOptions.ts'

type StepKindPickerProps = {
  value: AddableKind
  onChange: (kind: AddableKind) => void
  /** Why a kind can't be picked yet, read out with its card (which is disabled); null when it can. */
  unavailableReason: (kind: AddableKind) => string | null
  /** Shown under the cards, and announced with the picked one; null when the pick is fine. */
  error: string | null
}

// The kinds of step as cards, in groups (stepOptions.ts): the one picked is the one Add a step adds. A kind that
// can't be added yet is greyed. Native radio buttons, hidden, so the arrow keys and screen readers work as on any
// radio group; the card shows which is picked and which has focus.
export default function StepKindPicker({ value, onChange, unavailableReason, error }: StepKindPickerProps) {
  const name = useId()
  const errorId = `${name}-error`

  return (
    <div className="step-picker">
      {STEP_OPTION_GROUPS.map(group => (
        <fieldset key={group.label} className="step-picker-group">
          <legend className="step-picker-legend">{group.label}</legend>
          <div className="step-picker-options">
            {group.kinds.map(kind => {
              const { title, description } = STEP_OPTIONS[kind]
              const reason = unavailableReason(kind)
              const picked = kind === value
              return (
                <label key={kind} className={classNames('step-option', `step-kind-${kind}`, isGate(kind) && 'step-option-gate')}>
                  <input
                    className="visually-hidden"
                    type="radio"
                    name={name}
                    value={kind}
                    checked={picked}
                    disabled={reason !== null}
                    onChange={() => onChange(kind)}
                    aria-invalid={picked && error ? true : undefined}
                    aria-describedby={picked && error ? errorId : undefined}
                  />
                  <StepMark kind={kind} />
                  <span>
                    <span className="step-option-title">{title}</span>
                    {description && <span className="step-option-description">{description}</span>}
                    {/* The greyed card says enough on screen; a screen reader hears why it's unavailable. */}
                    {reason && <span className="visually-hidden">{reason}</span>}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>
      ))}
      {error && <p id={errorId} className="field-error">{error}</p>}
    </div>
  )
}
