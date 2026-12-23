import { useReactFlow } from '@xyflow/react'
import SelectField from '../../../components/SelectField.tsx'
import { ACTIONS, REQUEST_ACTION_IDS, type UnconnectedRequest } from '../flow.ts'
import type { FlowNode } from './flowGraph.ts'

const OPTIONS = REQUEST_ACTION_IDS.map(action => ({ value: action, label: ACTIONS[action].label }))

type RequestActionFieldProps = { id: string; step: UnconnectedRequest; disabled: boolean }

// Picks what a request step is for, in the diagram.
export default function RequestActionField({ id, step, disabled }: RequestActionFieldProps) {
  const { updateNodeData } = useReactFlow<FlowNode>()
  return (
    <SelectField
      // Keeps a press on the dropdown from dragging the step.
      className="nodrag"
      label="Inbound request for"
      value={step.action}
      options={OPTIONS}
      disabled={disabled}
      onChange={action => updateNodeData(id, { step: { ...step, action } })}
    />
  )
}
