import { use, useEffect } from 'react'
import { Handle, Position, useNodeConnections, useUpdateNodeInternals, type NodeProps } from '@xyflow/react'
import { classNames } from '../../../components/classNames.ts'
import { ACTION_NAMES, hasOutput, isGate, STEP_INPUTS, STEP_KINDS, type Step, type StepInput } from '../policyFlow.ts'
import { connectorCount, connectorId, type FlowNode } from './flowGraph.ts'
import { GlobalRolesContext } from './globalRolesContext.ts'
import StepMark from './StepMark.tsx'

// One step in the diagram. Its connection points follow the flow's rules (STEP_INPUTS).
export default function StepNode({ id, data: { step }, selected }: NodeProps<FlowNode>) {
  const inputs = STEP_INPUTS[step.kind]
  const gate = isGate(step.kind)
  const className = classNames(
    'flow-step',
    `step-kind-${step.kind}`,
    gate && 'flow-step-gate',
    selected && 'is-selected',
  )

  return (
    <div className={className}>
      {gate ? (
        <>
          <GateConnectors gateId={id} input={inputs[0]} />
          <span className="flow-step-gate-name">{STEP_KINDS[step.kind].label}</span>
        </>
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
              {input.label}{input.min === 0 && <span className="flow-step-note"> (optional)</span>}
            </li>
          ))}
        </ul>
      )}

      {hasOutput(step.kind) && <Handle type="source" position={Position.Right} />}
    </div>
  )
}

type InputHandleProps = {
  input: StepInput
  /** Which of the input's connectors, for one with several. */
  index?: number
  /** Greyed: the connector after the free one. */
  upcoming?: boolean
}

// An input's connection point, coloured for the kind of step it takes.
function InputHandle({ input, index = 0, upcoming = false }: InputHandleProps) {
  return (
    <Handle
      type="target"
      position={Position.Left}
      id={connectorId(input.id, index)}
      title={input.label}
      className={classNames(`step-kind-${input.from[0]}`, upcoming && 'is-upcoming')}
    />
  )
}

// A gate's connection points. There is always a free one, so the list grows as links are added.
function GateConnectors({ gateId, input }: { gateId: string; input: StepInput }) {
  const linked = useNodeConnections({ id: gateId, handleType: 'target' }).length
  const count = connectorCount(input, linked)

  // React Flow has to be told when a step's handles change, or links to a new one aren't drawn.
  const updateNodeInternals = useUpdateNodeInternals()
  useEffect(() => updateNodeInternals(gateId), [updateNodeInternals, gateId, count])

  return (
    <div className="flow-gate-connectors">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flow-gate-connector">
          <InputHandle input={input} index={index} upcoming={index > linked} />
        </div>
      ))}
    </div>
  )
}

// Who makes the step; for the request, as a sentence with where, and the action it asks for.
function StepDetail({ step }: { step: Step }) {
  switch (step.kind) {
    case 'request':
      return (
        <span className="flow-step-sentence">
          Inbound {ACTION_NAMES[step.action].toLowerCase()} request made by a user with role <span className="tag">{step.role}</span>{' '}
          in {step.scope.kind === 'repo' ? <span className="tag">{step.scope.repoName}</span> : 'any'} repo
        </span>
      )
    case 'approval':
      return <ApproverRole role={step.role} />
    default:
      return null
  }
}

// The role that approves, as a sentence, marked if it's a global one.
function ApproverRole({ role }: { role: string }) {
  const isGlobal = use(GlobalRolesContext).has(role)
  return (
    <span className="flow-step-sentence">
      Made by user with role <span className="tag">{role}</span>
      {isGlobal && <span className="flow-step-note"> (global)</span>}
    </span>
  )
}
