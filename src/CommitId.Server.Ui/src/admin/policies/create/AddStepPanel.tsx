import { useState } from 'react'
import type { LoadState } from '../../../hooks/useLoad.ts'
import type { NamedRole } from '../../roles/role.ts'
import { needsRole, type PolicyFlow, type Step } from '../policyFlow.ts'
import { unavailableReason, type AddableKind, type AddableRoleKind } from './newStep.ts'
import RoleStepForm from './RoleStepForm.tsx'
import StepKindPicker from './StepKindPicker.tsx'

type AddStepPanelProps = {
  /** The roles, which steps made by a role are picked from. */
  roles: LoadState<NamedRole[]>
  /** The flow so far, which decides what can be added next (newStep.ts). */
  flow: PolicyFlow
  onAdd: (step: Step) => void
}

// Beside the diagram: a button for each kind of step (StepKindPicker). One that needs nothing more is added at once;
// one made by a role swaps the panel for its own form (RoleStepForm), and adding it, or All steps, swaps back.
export default function AddStepPanel({ roles, flow, onAdd }: AddStepPanelProps) {
  const [settingUp, setSettingUp] = useState<AddableRoleKind | null>(null)
  // The kind last set up: its button takes the focus when the buttons come back, or it would be lost.
  const [lastSetUp, setLastSetUp] = useState<AddableRoleKind | null>(null)

  function pick(kind: AddableKind) {
    if (needsRole(kind)) setSettingUp(kind)
    else onAdd({ kind })
  }

  function backToPicker() {
    setLastSetUp(settingUp)
    setSettingUp(null)
  }

  if (settingUp) {
    return (
      <RoleStepForm
        kind={settingUp}
        roles={roles}
        onAdd={step => {
          onAdd(step)
          backToPicker()
        }}
        onBack={backToPicker}
      />
    )
  }
  return <StepKindPicker unavailableReason={kind => unavailableReason(kind, flow)} onPick={pick} autoFocusKind={lastSetUp} />
}
