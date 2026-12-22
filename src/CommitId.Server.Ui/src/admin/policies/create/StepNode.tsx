import { use, useEffect } from 'react'
import { Handle, Position, useNodeConnections, useUpdateNodeInternals, type NodeProps } from '@xyflow/react'
import { classNames } from '../../../components/classNames.ts'
import { hasOutput, isGate, STEP_INPUTS, STEP_KINDS, type PolicyAction, type Step, type StepInput } from '../policyFlow.ts'
import { connectorCount, connectorId, type FlowNode } from './flowGraph.ts'
import { GlobalRolesContext } from './globalRolesContext.ts'
import StepMark from './StepMark.tsx'

// One step in the diagram, whatever its kind: its mark and name as on its card in Add a step (StepMark), then who makes
// it (no one makes an Execute step). Its handles come from the rules: an input handle on the left for each of
// STEP_INPUTS[kind], named when there is more than one, and an output handle on the right unless it ends the flow. A
// gate's one input has a growing list of them instead (GateConnectors).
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

// In the colour of the kind of step it's for: the first it takes, as a gate only passes on approvals.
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

// A gate's connectors down its left edge: one per link, a free one, and a greyed one, which turns normal as the free
// one is taken. A link dropped on the greyed one is taken too, and drawn to the free one (onConnectors in flowGraph.ts).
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

// What each action's request is called, in the request's sentence.
const REQUEST_NAMES: Record<PolicyAction, string> = {
  'sign-commit': 'commit signing',
  'sign-release-tag': 'release tag signing',
}

// Who makes the step; for the request, as a sentence with where, and the action it asks for.
function StepDetail({ step }: { step: Step }) {
  switch (step.kind) {
    case 'request':
      return (
        <span className="flow-step-sentence">
          Inbound {REQUEST_NAMES[step.action]} request made by a user with role <span className="tag">{step.role}</span>{' '}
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
