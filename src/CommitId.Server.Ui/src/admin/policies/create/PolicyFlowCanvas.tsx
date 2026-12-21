import { useMemo } from 'react'
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  type DefaultEdgeOptions,
  type EdgeMarker,
  type NodeTypes,
  type ProOptions,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import StepNode from './StepNode.tsx'
import { FLOW_FIT, type PolicyFlowEditor } from './usePolicyFlowEditor.ts'

// Declared once, outside the component: React Flow re-registers its node types whenever this object changes.
const NODE_TYPES = { step: StepNode } satisfies NodeTypes

const EDGE_OPTIONS: DefaultEdgeOptions = {
  markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--tide-teal-500)' },
}
// A selected link's arrowhead, dark like its line (--xy-edge-stroke-selected in app.css). An arrowhead is drawn
// apart from its line, so CSS can't colour it to match.
const SELECTED_MARKER: EdgeMarker = { type: MarkerType.ArrowClosed, color: 'var(--tide-teal-800)' }

const DELETE_KEYS = ['Backspace', 'Delete']

// No "React Flow" link in the diagram's corner. Its MIT licence allows hiding it, but React Flow asks that only Pro
// subscribers do, and says so in the browser console in development.
const PRO_OPTIONS: ProOptions = { hideAttribution: true }

// The diagram of a policy flow: steps to drag about, links drawn from an output (right) to an input (left).
// A link the rules refuse can't be drawn, and the line under the diagram says why.
export default function PolicyFlowCanvas({ editor }: { editor: PolicyFlowEditor }) {
  const edges = useMemo(
    () => editor.edges.map(edge => (edge.selected ? { ...edge, markerEnd: SELECTED_MARKER } : edge)),
    [editor.edges],
  )

  return (
    <div className="flow-canvas-area">
      <div className="flow-canvas">
        <ReactFlow
          nodes={editor.nodes}
          edges={edges}
          onNodesChange={editor.onNodesChange}
          onEdgesChange={editor.onEdgesChange}
          nodeTypes={NODE_TYPES}
          defaultEdgeOptions={EDGE_OPTIONS}
          isValidConnection={editor.isValidConnection}
          onConnect={editor.onConnect}
          onConnectEnd={editor.onConnectEnd}
          deleteKeyCode={DELETE_KEYS}
          // The app is light only; React Flow would otherwise follow the system's dark mode.
          forceColorMode="light"
          maxZoom={1.5}
          // A saved flow being edited opens in view.
          fitView
          fitViewOptions={FLOW_FIT}
          // The wheel scrolls the page, as anywhere else; Ctrl+wheel, a pinch and the +/- buttons zoom.
          zoomOnScroll={false}
          preventScrolling={false}
          proOptions={PRO_OPTIONS}
        >
          <Background gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Always in the page, so a screen reader reads out each new refusal. */}
      <div role="status">{editor.refusedLink && <p className="message error">{editor.refusedLink}</p>}</div>
    </div>
  )
}
