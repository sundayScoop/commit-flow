import { Handle, Position, type NodeProps } from '@xyflow/react'
import { classNames } from '../../../components/classNames.ts'
import { shortScopeLabel } from '../../roles/role.ts'
import { ACTIONS, hasInput, hasOutput, STEP_KINDS, type Step } from '../flow.ts'
import type { FlowNode } from './flowGraph.ts'
import RequestActionField from './RequestActionField.tsx'
import StepMark from './StepMark.tsx'

// One step in the diagram, with its input on the left and its output on the right. Each takes any number of links.
export default function StepNode({ id, data: { step, readOnly }, selected }: NodeProps<FlowNode>) {
  return (
    <div className={classNames('flow-step', `step-kind-${step.kind}`, selected && 'is-selected')}>
      <span className="flow-step-kind">
        <StepMark kind={step.kind} />
        {STEP_KINDS[step.kind].label}
      </span>
      <StepDetail id={id} step={step} readOnly={readOnly} />

      {hasInput(step.kind) && <Handle type="target" position={Position.Left} />}
      {hasOutput(step.kind) && <Handle type="source" position={Position.Right} />}
    </div>
  )
}

// What the step is, as a sentence, or a dropdown for a request with no role connected.
function StepDetail({ id, step, readOnly }: { id: string; step: Step; readOnly: boolean }) {
  switch (step.kind) {
    case 'request':
      if (step.role === undefined) return <RequestActionField id={id} step={step} disabled={readOnly} />
      return (
        <span className="flow-step-sentence">
          Inbound {ACTIONS[step.action].label.toLowerCase()} request made by a user with role{' '}
          <span className="tag">{step.role}</span> in {step.scope.kind === 'repo' ? <span className="tag">{step.scope.repoName}</span> : 'any'} repo
        </span>
      )
    case 'approval':
      return (
        <span className="flow-step-sentence">
          Made by user with role <span className="tag">{step.role}</span>
          <span className="flow-step-note"> ({shortScopeLabel(step.scope)})</span>
        </span>
      )
    case 'execute':
      return <span className="flow-step-sentence">Execute this Request</span>
  }
}
