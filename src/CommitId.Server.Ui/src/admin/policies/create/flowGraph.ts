import type { Connection, Edge, Node, XYPosition } from '@xyflow/react'
import {
  isGate,
  stepName,
  type FlowLink,
  type PolicyFlow,
  type Step,
  type StepInput,
  type StepKind,
} from '../policyFlow.ts'

// Converts a policy's flow to React Flow's nodes and edges, and back, and decides where steps go.
//
// An input that takes several links shows a connector for each, plus spare ones. Which connector a link is on means
// nothing to the policy.

export type FlowNode = Node<{ step: Step }, 'step'>

/** The flow the diagram shows, as the rules check it and a policy saves it. */
export function toPolicyFlow(nodes: readonly FlowNode[], edges: readonly Edge[]): PolicyFlow {
  return {
    steps: nodes.map(node => ({ ...node.data.step, id: node.id })),
    links: edges.map(linkOf).filter(link => link !== null),
  }
}

/** The handle id of an input's connector, counted from 0 at the top, e.g. "approvals:0". */
export function connectorId(inputId: string, index: number): string {
  return `${inputId}:${index}`
}

/** The id of the input a connector is on: what connectorId was given. */
function inputIdOf(connector: string): string {
  return connector.split(':')[0]
}

/** How many connectors an input shows: one per link, plus spares, up to its max. */
export function connectorCount(input: StepInput, linked: number): number {
  return Math.min(input.max, linked + 2)
}

/** Gives each edge its own connector, leaving no gaps. */
export function onConnectors(edges: readonly Edge[]): Edge[] {
  // How many edges each input has so far, by its step and id.
  const linkedSoFar = new Map<string, number>()
  return edges.map(edge => {
    const link = linkOf(edge)
    if (!link) return edge
    const input = `${link.to} ${link.input}`
    const index = linkedSoFar.get(input) ?? 0
    linkedSoFar.set(input, index + 1)
    return { ...edge, targetHandle: connectorId(link.input, index) }
  })
}

/** The link a connection makes, or null if it isn't on an input. */
export function linkOf(connection: Connection | Edge): FlowLink | null {
  const { source, target, targetHandle } = connection
  return targetHandle ? { from: source, to: target, input: inputIdOf(targetHandle) } : null
}

/** Draws a saved flow, which has no positions of its own. The request can't be deleted: the policy is for it. */
export function flowGraph(flow: PolicyFlow): { nodes: FlowNode[]; edges: Edge[] } {
  const nodes: FlowNode[] = []
  for (const step of [...flow.steps].sort((a, b) => LAYOUT[a.kind].order - LAYOUT[b.kind].order)) {
    const linked = flow.links.filter(link => link.to === step.id).length
    const node = newStepNode(step.id, step, nodes, linked)
    nodes.push(step.kind === 'request' ? { ...node, deletable: false } : node)
  }
  return { nodes, edges: flow.links.map(edgeOf) }
}

/** The edge that draws a link. onConnectors then picks its connector. */
export function edgeOf({ from, to, input }: FlowLink): Edge {
  return { id: `${from}-${to}-${input}`, source: from, target: to, targetHandle: connectorId(input, 0) }
}

/** A node for a new step with `linked` links to it, placed in its column (see placeFor). */
export function newStepNode(id: string, step: Step, existing: readonly FlowNode[], linked = 0): FlowNode {
  const height = estimatedHeight(step.kind, linked)
  return {
    id,
    type: 'step',
    position: placeFor(step.kind, height, existing),
    initialHeight: height,
    data: { step },
    ariaLabel: stepName(step),
  }
}

// Steps are placed in columns, left to right in the order the flow runs. The spacing goes with the step widths in
// app.css.
const COLUMN_X = [0, 240, 380]
const ROW_GAP = 32
/** The height each link adds to a gate, as it adds a connector (.flow-gate-connector in app.css). */
const CONNECTOR_HEIGHT = 20

type StepLayout = {
  /** Its column, an index of COLUMN_X. */
  column: number
  /** The order steps are placed in when a saved flow is drawn. */
  order: number
  /** An estimate, used until React Flow has measured the step. */
  height: number
}

const LAYOUT: Record<StepKind, StepLayout> = {
  request: { column: 0, order: 0, height: 132 },
  approval: { column: 0, order: 1, height: 120 },
  and: { column: 1, order: 2, height: 61 },
  or: { column: 1, order: 2, height: 61 },
  execute: { column: 2, order: 3, height: 120 },
}

// Places a step below the others in its column, or the first gate level with the approvals it will join.
function placeFor(kind: StepKind, height: number, existing: readonly FlowNode[]): XYPosition {
  const { column } = LAYOUT[kind]
  const x = COLUMN_X[column]
  const inColumn = existing.filter(node => LAYOUT[node.data.step.kind].column === column)
  if (inColumn.length > 0) return { x, y: Math.max(...inColumn.map(bottomOf)) + ROW_GAP }

  const approvals = existing.filter(node => node.data.step.kind === 'approval')
  if (isGate(kind) && approvals.length > 0) {
    const top = Math.min(...approvals.map(node => node.position.y))
    const bottom = Math.max(...approvals.map(bottomOf))
    return { x, y: (top + bottom - height) / 2 }
  }
  return { x, y: 0 }
}

function estimatedHeight(kind: StepKind, linked: number): number {
  return LAYOUT[kind].height + (isGate(kind) ? linked * CONNECTOR_HEIGHT : 0)
}

function bottomOf(node: FlowNode): number {
  return node.position.y + (node.measured?.height ?? node.initialHeight ?? 0)
}
