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
import { checkLink, findProblems, type LinkCheck, type PolicyFlow, type Step } from '../policyFlow.ts'
import { edgeOf, flowGraph, linkOf, newStepNode, onConnectors, toPolicyFlow, type FlowNode } from './flowGraph.ts'

/** What usePolicyFlowEditor returns: hand it to PolicyFlowCanvas. */
export type PolicyFlowEditor = ReturnType<typeof usePolicyFlowEditor>

/**
 * How the diagram is brought into view, as it opens and as a step is added: the whole flow, never shrunk below 80%,
 * where the steps' text gets too small to read (a flow too wide for that is centred, to pan across), nor enlarged.
 * (A bare number as padding would be pixels.)
 */
export const FLOW_FIT: FitViewOptions = { padding: '10%', minZoom: 0.8, maxZoom: 1 }

/** Why a link is refused that doesn't run from an output to an input, e.g. one between two outputs. */
const OUTPUT_TO_INPUT = "Connect a step's output (right) to another step's input (left)."

/**
 * The state of a policy flow being drawn, starting from `initialFlow`, whose request can't be deleted (flowGraph.ts):
 * its steps and links (as React Flow nodes and edges), the domain flow they make, and what's still wrong with it. Links
 * are checked against the rules in policyFlow.ts as they are drawn, so the diagram never holds one the rules refuse.
 *
 * Uses useReactFlow, so call it inside a <ReactFlowProvider>.
 */
export function usePolicyFlowEditor(initialFlow: PolicyFlow) {
  const [initial] = useState(() => flowGraph(initialFlow))
  const [nodes, setNodes, onNodesChange] = useNodesState<FlowNode>(initial.nodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges)
  // Why the last link the admin drew was refused, until they draw or add something else.
  const [refusedLink, setRefusedLink] = useState<string | null>(null)
  const { fitView } = useReactFlow<FlowNode, Edge>()

  const flow = useMemo(() => toPolicyFlow(nodes, edges), [nodes, edges])
  const drawnEdges = useMemo(() => onConnectors(edges), [edges])
  const problems = useMemo(() => findProblems(flow), [flow])

  function check(connection: Connection | Edge): LinkCheck {
    const link = linkOf(connection)
    return link ? checkLink(flow, link) : { ok: false, reason: OUTPUT_TO_INPUT }
  }

  return {
    nodes,
    edges: drawnEdges,
    onNodesChange,
    onEdgesChange,
    /** The flow as policyFlow.ts sees it. */
    flow,
    /** What stops it being a complete policy; empty when it's ready. */
    problems,
    refusedLink,

    /** Adds a step, selected, below the others in its column, and brings the whole flow into view. */
    addStep(step: Step) {
      const id = crypto.randomUUID()
      setNodes(current => [
        ...current.map(node => (node.selected ? { ...node, selected: false } : node)),
        { ...newStepNode(id, step, current), selected: true },
      ])
      setRefusedLink(null)
      // Waits for the new node to be measured, so it is in view too.
      void fitView({ ...FLOW_FIT, duration: 200 })
    },

    /** For React Flow's isValidConnection: whether the rules allow a link, checked while it is being drawn. */
    isValidConnection: (connection: Connection | Edge) => check(connection).ok,

    /** For React Flow's onConnect: adds a link the rules allow. */
    onConnect(connection: Connection) {
      const link = linkOf(connection)
      const result = check(connection)
      if (link && result.ok) setEdges(current => [...current, edgeOf(link)])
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
