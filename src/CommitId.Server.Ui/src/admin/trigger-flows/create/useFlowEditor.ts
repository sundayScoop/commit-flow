import { useMemo, useState } from 'react'
import {
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type FitViewOptions,
  type OnConnectEnd,
} from '@xyflow/react'
import { checkLink, findProblems, linksWithApproval, type Flow, type Step } from '../flow.ts'
import { edgeOf, flowGraph, linkOf, toFlow, withNewStep, type FlowNode } from './flowGraph.ts'

/** What useFlowEditor returns: hand it to FlowCanvas. */
export type FlowEditor = ReturnType<typeof useFlowEditor>

/** How the diagram is fitted into view: all of it, but never too small to read. */
export const FLOW_FIT: FitViewOptions = { padding: '10%', minZoom: 0.8, maxZoom: 1 }

/** Why a link that doesn't run from an output to an input is refused. */
const OUTPUT_TO_INPUT = "Connect a step's output (right) to another step's input (left)."

/**
 * The state of a flow being drawn: its steps and links, and what's still wrong with it. Links are checked against
 * the rules as they are drawn. A read-only one is only for looking at.
 *
 * Call it inside a <ReactFlowProvider>.
 */
export function useFlowEditor(initialFlow: Flow, readOnly: boolean) {
  const [initial] = useState(() => flowGraph(initialFlow, readOnly))
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(initial.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges)
  // Why the last link the admin drew was refused, until they draw or add something else.
  const [refusedLink, setRefusedLink] = useState<string | null>(null)
  const { fitView } = useReactFlow<FlowNode, Edge>()

  const flow = useMemo(() => toFlow(nodes, edges), [nodes, edges])
  const problems = useMemo(() => findProblems(flow), [flow])

  const check = (connection: Connection | Edge) => checkLink(flow, linkOf(connection))

  return {
    nodes,
    edges,
    onNodesChange,
    onEdgesChange,
    /** The flow as flow.ts sees it. */
    flow,
    /** What stops it being a complete trigger flow; empty when it's ready. */
    problems,
    refusedLink,
    readOnly,

    /** Adds a step, selected, and brings the whole flow into view. An approval is linked in just before Execute. */
    addStep(step: Step) {
      const id = crypto.randomUUID()
      setNodes(current => withNewStep(current, id, step))
      if (step.kind === 'approval') setEdges(linksWithApproval(flow, id).map(edgeOf))
      setRefusedLink(null)
      // Waits for the new node to be measured, so it is in view too.
      void fitView({ ...FLOW_FIT, duration: 200 })
    },

    /** Selects one step or link, by id, and nothing else. */
    selectOnly(id: string) {
      setNodes(current => current.map(node => ({ ...node, selected: node.id === id })))
      setEdges(current => current.map(edge => ({ ...edge, selected: edge.id === id })))
    },

    /** Checks a link while it is being drawn. */
    isValidConnection: (connection: Connection | Edge) => check(connection).ok,

    /** For React Flow's onConnect: adds a link the rules allow. */
    onConnect(connection: Connection) {
      const result = check(connection)
      if (result.ok) setEdges(current => [...current, edgeOf(linkOf(connection))])
      setRefusedLink(result.ok ? null : result.reason)
    },

    /** For React Flow's onConnectEnd: says why, when a link was dropped on an input the rules refuse. */
    onConnectEnd: ((_event, state) => {
      const { isValid, fromHandle, toHandle } = state
      if (isValid !== false || !fromHandle || !toHandle) return
      if (fromHandle.type === toHandle.type) {
        setRefusedLink(OUTPUT_TO_INPUT)
        return
      }
      // Drawn either way round: from an output to an input, or back from an input to an output.
      const [source, target] = fromHandle.type === 'source' ? [fromHandle, toHandle] : [toHandle, fromHandle]
      const result = check({
        source: source.nodeId,
        sourceHandle: source.id ?? null,
        target: target.nodeId,
        targetHandle: target.id ?? null,
      })
      if (!result.ok) setRefusedLink(result.reason)
    }) satisfies OnConnectEnd,
  }
}
