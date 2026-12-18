import { Background, Controls, MarkerType, ReactFlow, type DefaultEdgeOptions, type NodeTypes } from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import StepNode from './StepNode.tsx'
import type { PolicyFlowEditor } from './usePolicyFlowEditor.ts'

// Declared once, outside the component: React Flow re-registers its node types whenever this object changes.
const NODE_TYPES = { step: StepNode } satisfies NodeTypes

const EDGE_OPTIONS: DefaultEdgeOptions = {
  markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--tide-teal-500)' },
}

const DELETE_KEYS = ['Backspace', 'Delete']

// The diagram of a policy flow: steps to drag about, links drawn from an output (right) to an input (left).
// A link the rules refuse can't be drawn, and the line under the diagram says why.
export default function PolicyFlowCanvas({ editor }: { editor: PolicyFlowEditor }) {
  return (
    <div className="flow-canvas-area">
      <div className="flow-canvas">
        <ReactFlow
          nodes={editor.nodes}
          edges={editor.edges}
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
        >
          <Background gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>

        {editor.nodes.length === 0 && (
          <div className="flow-canvas-empty">
            <p><strong>Add steps to describe the flow.</strong></p>
            <p>
              Every flow starts with one request. An Execute step needs that request, and can also need approval: one
              Approval step, or several combined with AND / OR gates. An action follows an Execute step.
            </p>
          </div>
        )}
      </div>

      {/* Always in the page, so a screen reader reads out each new refusal. */}
      <div role="status">{editor.refusedLink && <p className="message error">{editor.refusedLink}</p>}</div>
      <p className="message">
        Drag from a step's right edge to the next step's left edge to connect them. Select a step or a link and press
        Delete to remove it.
      </p>
    </div>
  )
}
