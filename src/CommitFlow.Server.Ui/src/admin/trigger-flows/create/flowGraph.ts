import type { Connection, Edge, Node, XYPosition } from '@xyflow/react'
import { stepName, type FlowLink, type Flow, type Step, type StepKind } from '../flow.ts'

// Converts a flow to React Flow's nodes and edges, and back, and decides where steps go.

export type FlowNode = Node<{ step: Step; readOnly: boolean }, 'step'>

/** The flow the diagram shows, as the rules check it and a trigger flow saves it. */
export function toFlow(nodes: readonly FlowNode[], edges: readonly Edge[]): Flow {
  return {
    steps: nodes.map(({ id, data, position }) => ({
      ...data.step,
      id,
      position: { x: Math.round(position.x), y: Math.round(position.y) },
    })),
    links: edges.map(linkOf),
  }
}

/** The link a connection makes. */
export function linkOf({ source, target }: Connection | Edge): FlowLink {
  return { from: source, to: target }
}

/** The edge that draws a link. */
export function edgeOf({ from, to }: FlowLink): Edge {
  return { id: `${from}-${to}`, source: from, target: to }
}

// Sizes in the diagram. The widths must match .flow-step in app.css. The heights are estimates, used until React Flow
// has measured the step.
const STEP_SIZES: Record<StepKind, { width: number; height: number }> = {
  request: { width: 288, height: 132 },
  approval: { width: 176, height: 106 },
  execute: { width: 176, height: 82 },
}
const COLUMN_GAP = 64
const ROW_GAP = 32

/**
 * Draws a flow. Steps go where they were saved; those with no position go left to right in columns, with parallel steps
 * stacked in one column. The request can't be deleted: every flow starts with one. In a read-only one, no step changes.
 */
export function flowGraph(flow: Flow, readOnly: boolean): { nodes: FlowNode[]; edges: Edge[] } {
  const columnOf = columnsOf(flow)
  const nodes: FlowNode[] = []
  let x = 0
  for (const column of [...new Set(columnOf.values())].sort((a, b) => a - b)) {
    const steps = flow.steps.filter(step => columnOf.get(step.id) === column)
    const sizes = steps.map(step => STEP_SIZES[step.kind])
    // Every column is centred on the same line.
    let y = -(sizes.reduce((sum, size) => sum + size.height, 0) + ROW_GAP * (steps.length - 1)) / 2
    steps.forEach((step, index) => {
      const node = stepNode(step.id, step, step.position ?? { x, y }, readOnly)
      nodes.push(step.kind === 'request' ? { ...node, deletable: false } : node)
      y += sizes[index].height + ROW_GAP
    })
    x += Math.max(...sizes.map(size => size.width)) + COLUMN_GAP
  }
  return { nodes, edges: flow.links.map(edgeOf) }
}

/**
 * The nodes with a new step added, the only one selected. An approval takes Execute's place, and Execute moves right.
 * Without an Execute, the step goes to the right of the others.
 */
export function withNewStep(nodes: readonly FlowNode[], id: string, step: Step): FlowNode[] {
  const execute = nodes.find(node => node.data.step.kind === 'execute')
  const last = nodes.reduce((a, b) => (rightOf(b) > rightOf(a) ? b : a))
  const x = execute ? execute.position.x : rightOf(last) + COLUMN_GAP
  const { width, height } = STEP_SIZES[step.kind]
  const added = stepNode(id, step, { x, y: middleOf(execute ?? last) - height / 2 }, false)

  return [
    ...nodes.map(node => ({
      ...node,
      selected: false,
      position: node === execute ? { ...node.position, x: x + width + COLUMN_GAP } : node.position,
    })),
    { ...added, selected: true },
  ]
}

function stepNode(id: string, step: Step, position: XYPosition, readOnly: boolean): FlowNode {
  return {
    id,
    type: 'step',
    position,
    initialHeight: STEP_SIZES[step.kind].height,
    data: { step, readOnly },
    ariaLabel: stepName(step),
  }
}

/** Each step's column, by id: the most links on any way to it from the request, which is in column 0. */
function columnsOf(flow: Flow): Map<string, number> {
  const columns = new Map(flow.steps.map(step => [step.id, step.kind === 'request' ? 0 : 1]))
  // Each round settles at least one more column, so there are never more rounds than steps.
  for (let round = 0; round < flow.steps.length; round++) {
    for (const { from, to } of flow.links) {
      columns.set(to, Math.max(columns.get(to) ?? 0, (columns.get(from) ?? 0) + 1))
    }
  }
  return columns
}

function rightOf(node: FlowNode): number {
  return node.position.x + (node.measured?.width ?? STEP_SIZES[node.data.step.kind].width)
}

function middleOf(node: FlowNode): number {
  return node.position.y + (node.measured?.height ?? STEP_SIZES[node.data.step.kind].height) / 2
}
