import { Handle, Position, type NodeProps } from '@xyflow/react'
import { classNames } from '../../../components/classNames.ts'
import { hasOutput, isGate, POLICY_ACTIONS, STEP_INPUTS, STEP_KINDS, type Step, type StepInput } from '../policyFlow.ts'
import type { StepNode as StepNodeType } from './flowGraph.ts'
import StepMark from './StepMark.tsx'

// One step in the diagram, whatever its kind: its mark and name as on its card in Add a step (StepMark), then who makes
// it (no one makes an Execute step). Its handles come from the rules: an input handle on the left for each of
// STEP_INPUTS[kind], named when there is more than one, and an output handle on the right unless it ends the flow.
export default function StepNode({ data: { step }, selected }: NodeProps<StepNodeType>) {
  const inputs = STEP_INPUTS[step.kind]
  const gate = isGate(step.kind)

  return (
    <div className={classNames('flow-step', `step-kind-${step.kind}`, gate && 'flow-step-gate', selected && 'is-selected')}>
      {inputs.length === 1 && <InputHandle input={inputs[0]} />}

      {gate ? (
        <span className="flow-step-operator">{step.kind.toUpperCase()}</span>
      ) : (
        <>
          <span className="flow-step-kind">
            <StepMark kind={step.kind} />
            {STEP_KINDS[step.kind].label}
          </span>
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

// Who makes the step; for the request, as a sentence with where, and the action it asks for.
function StepDetail({ step }: { step: Step }) {
  switch (step.kind) {
    case 'request':
      return (
        <span className="flow-step-sentence">
          When a request with role <span className="tag">{step.role}</span> {step.scope.kind === 'repo' ? <>in <span className="tag">{step.scope.repoName}</span></> : 'in any repo'}{' '}
          asks to execute{' '}
          <span className="flow-step-detail">{POLICY_ACTIONS[step.action]}</span>
        </span>
      )
    case 'approval':
      return <span className="tag">{step.role}</span>
    default:
      return null
  }
}
