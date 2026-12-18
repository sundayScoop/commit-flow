import type { Connection, Edge, Node, XYPosition } from '@xyflow/react'
import { stepName, type FlowLink, type PolicyFlow, type Step, type StepKind } from '../policyFlow.ts'

// The policy flow as React Flow's nodes and edges, and back. No rendering in here.
//
// Each step is a node of type 'step' (see StepNode.tsx), its Step in `data`. Each link is an edge whose target
// handle is the input's id (STEP_INPUTS); an output has a single handle, so it needs no id.

export type StepNode = Node<{ step: Step }, 'step'>

/** The domain flow the diagram shows: what the rules in policyFlow.ts check, and what a policy saves. */
export function toPolicyFlow(nodes: readonly StepNode[], edges: readonly Edge[]): PolicyFlow {
  return {
    steps: nodes.map(node => ({ ...node.data.step, id: node.id })),
    links: edges.map(linkOf).filter(link => link !== null),
  }
}

/** The link a connection (or edge) would make; null without a target handle, which every input has. */
export function linkOf(connection: Connection | Edge): FlowLink | null {
  const input = connection.targetHandle
  return input ? { from: connection.source, to: connection.target, input } : null
}

/** A node for a new step, placed below the others in its column. */
export function newStepNode(id: string, step: Step, existing: readonly StepNode[]): StepNode {
  return {
    id,
    type: 'step',
    position: placeFor(step.kind, existing),
    data: { step },
    ariaLabel: stepName(step),
  }
}

// New steps go in columns, left to right in the order the flow runs: requests and approvals, gates, Execute
// steps, actions. The admin can drag them anywhere after.
const COLUMN: Record<StepKind, number> = { request: 0, approval: 0, and: 1, or: 1, execute: 2, action: 3 }
const COLUMN_X = [0, 280, 460, 760]
const ROW_GAP = 32
/** A node's height until React Flow has measured it. */
const ESTIMATED_HEIGHT = 80

function placeFor(kind: StepKind, existing: readonly StepNode[]): XYPosition {
  const column = COLUMN[kind]
  const bottoms = existing
    .filter(node => COLUMN[node.data.step.kind] === column)
    .map(node => node.position.y + (node.measured?.height ?? ESTIMATED_HEIGHT))
  return { x: COLUMN_X[column], y: bottoms.length > 0 ? Math.max(...bottoms) + ROW_GAP : 0 }
}
