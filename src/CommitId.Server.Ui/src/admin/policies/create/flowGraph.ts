import type { Connection, Edge, Node, XYPosition } from '@xyflow/react'
import { isGate, stepName, type FlowLink, type PolicyFlow, type Step, type StepKind } from '../policyFlow.ts'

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

/**
 * The diagram of a flow, which has no positions: its steps placed as if added in the order a flow runs (the request,
 * approvals, gates, then Execute; see placeFor), and its links. The request can't be dragged or deleted: the policy
 * is for it.
 */
export function flowGraph(flow: PolicyFlow): { nodes: StepNode[]; edges: Edge[] } {
  const nodes: StepNode[] = []
  for (const step of [...flow.steps].sort((a, b) => ADD_ORDER[a.kind] - ADD_ORDER[b.kind])) {
    const node = newStepNode(step.id, step, nodes)
    nodes.push(step.kind === 'request' ? { ...node, draggable: false, deletable: false } : node)
  }
  const edges = flow.links.map(({ from, to, input }): Edge => ({
    id: `${from}-${to}-${input}`,
    source: from,
    target: to,
    targetHandle: input,
  }))
  return { nodes, edges }
}

/** A node for a new step, placed in its column (see placeFor). */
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
// steps. The admin can drag them anywhere after. The columns are as close as the steps' width (176px, in app.css)
// allows, so a whole flow fits a narrow diagram without being shrunk past reading. The request is wider (288px), and
// reaches under the gates' column; it sits at the top, above the approvals the gates are level with.
const COLUMN: Record<StepKind, number> = { request: 0, approval: 0, and: 1, or: 1, execute: 2 }
const COLUMN_X = [0, 240, 380]
const ROW_GAP = 32
/** Each kind's height until React Flow has measured it, as a whole saved flow is placed before any is. */
const ESTIMATED_HEIGHT: Record<StepKind, number> = { request: 132, approval: 80, and: 36, or: 36, execute: 120 }
// The order a flow is drawn in, as Add a step allows it: approvals need the request, and gates the approvals.
const ADD_ORDER: Record<StepKind, number> = { request: 0, approval: 1, and: 2, or: 2, execute: 3 }

// Below the others in its column. The first gate instead goes level with the middle of the approvals it will join, so
// their links to it don't cross the request's link along the top.
function placeFor(kind: StepKind, existing: readonly StepNode[]): XYPosition {
  const column = COLUMN[kind]
  const x = COLUMN_X[column]
  const inColumn = existing.filter(node => COLUMN[node.data.step.kind] === column)
  if (inColumn.length > 0) return { x, y: Math.max(...inColumn.map(bottomOf)) + ROW_GAP }

  const approvals = existing.filter(node => node.data.step.kind === 'approval')
  if (isGate(kind) && approvals.length > 0) {
    const top = Math.min(...approvals.map(node => node.position.y))
    const bottom = Math.max(...approvals.map(bottomOf))
    return { x, y: (top + bottom - ESTIMATED_HEIGHT[kind]) / 2 }
  }
  return { x, y: 0 }
}

function bottomOf(node: StepNode): number {
  return node.position.y + (node.measured?.height ?? ESTIMATED_HEIGHT[node.data.step.kind])
}
