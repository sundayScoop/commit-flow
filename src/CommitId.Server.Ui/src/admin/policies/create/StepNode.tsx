import { Handle, Position, type NodeProps } from '@xyflow/react'
import { hasOutput, POLICY_ACTIONS, STEP_INPUTS, STEP_KINDS, type Step, type StepInput } from '../policyFlow.ts'
import type { StepNode as StepNodeType } from './flowGraph.ts'

// One step in the diagram, whatever its kind. Its handles come from the rules: an input handle on the left for each
// of STEP_INPUTS[kind], named when there is more than one, and an output handle on the right unless it ends the flow.
export default function StepNode({ data: { step }, selected }: NodeProps<StepNodeType>) {
  const inputs = STEP_INPUTS[step.kind]
  const gate = step.kind === 'and' || step.kind === 'or'
  const className = `flow-step flow-step-${step.kind}${gate ? ' flow-step-gate' : ''}${selected ? ' is-selected' : ''}`

  return (
    <div className={className}>
      {inputs.length === 1 && <InputHandle input={inputs[0]} />}

      {gate ? (
        <span className="flow-step-operator">{step.kind.toUpperCase()}</span>
      ) : (
        <>
          <span className="flow-step-kind">{STEP_KINDS[step.kind].label}</span>
          <StepDetail step={step} />
        </>
      )}

      {inputs.length > 1 && (
        <ul className="flow-step-inputs">
          {inputs.map(input => (
            <li key={input.id} className="flow-step-input">
              <InputHandle input={input} />
              {input.label}{input.min === 0 && <span className="flow-step-optional"> (optional)</span>}
            </li>
          ))}
        </ul>
      )}

      {hasOutput(step.kind) && <Handle type="source" position={Position.Right} />}
    </div>
  )
}

function InputHandle({ input }: { input: StepInput }) {
  return <Handle type="target" position={Position.Left} id={input.id} title={input.label} />
}

// Who makes the step, or what the action is.
function StepDetail({ step }: { step: Step }) {
  switch (step.kind) {
    case 'request':
    case 'approval':
    case 'execute':
      return <span className="tag">{step.role}</span>
    case 'action':
      return <span className="flow-step-detail">{POLICY_ACTIONS[step.action]}</span>
    default:
      return null
  }
}
