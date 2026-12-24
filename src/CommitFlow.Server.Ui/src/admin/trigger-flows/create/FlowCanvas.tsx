import { useCallback, useMemo, useState, type MouseEvent } from 'react'
import {
  Background,
  Controls,
  MarkerType,
  ReactFlow,
  type DefaultEdgeOptions,
  type Edge,
  type EdgeMarker,
  type NodeTypes,
  type ProOptions,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import DeleteStepButton from './DeleteStepButton.tsx'
import FlowContextMenu, { type FlowMenuTarget } from './FlowContextMenu.tsx'
import type { FlowNode } from './flowGraph.ts'
import StepNode from './StepNode.tsx'
import { FLOW_FIT, type FlowEditor } from './useFlowEditor.ts'

// Kept outside the component: React Flow re-registers its node types whenever this object changes.
const NODE_TYPES = { step: StepNode } satisfies NodeTypes

const EDGE_OPTIONS: DefaultEdgeOptions = {
  markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--tide-teal-500)' },
}
// A selected link's arrowhead, coloured to match its line, which CSS can't do.
const SELECTED_MARKER: EdgeMarker = { type: MarkerType.ArrowClosed, color: 'var(--tide-teal-800)' }

const DELETE_KEYS = ['Backspace', 'Delete']

// Hides the "React Flow" link. The licence allows it, though React Flow asks that only Pro subscribers do.
const PRO_OPTIONS: ProOptions = { hideAttribution: true }

// The diagram of a trigger flow. Links the rules refuse can't be drawn, and it says why. A read-only one can only be
// moved around and zoomed.
export default function FlowCanvas({ editor }: { editor: FlowEditor }) {
  const edges = useMemo(
    () => editor.edges.map(edge => (edge.selected ? { ...edge, markerEnd: SELECTED_MARKER } : edge)),
    [editor.edges],
  )

  // The open right-click menu, if any.
  const [menu, setMenu] = useState<FlowMenuTarget | null>(null)
  const closeMenu = useCallback(() => setMenu(null), [])

  // Each also selects what was right-clicked, to show what the menu is for.
  function openStepMenu(event: MouseEvent, node: FlowNode) {
    event.preventDefault()
    editor.selectOnly(node.id)
    setMenu({ x: event.clientX, y: event.clientY, node })
  }
  function openLinkMenu(event: MouseEvent, edge: Edge) {
    event.preventDefault()
    editor.selectOnly(edge.id)
    setMenu({ x: event.clientX, y: event.clientY, edge })
  }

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
          onNodeContextMenu={editor.readOnly ? undefined : openStepMenu}
          onEdgeContextMenu={editor.readOnly ? undefined : openLinkMenu}
          deleteKeyCode={editor.readOnly ? null : DELETE_KEYS}
          nodesDraggable={!editor.readOnly}
          nodesConnectable={!editor.readOnly}
          elementsSelectable={!editor.readOnly}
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
          <Controls showInteractive={false}>
            {!editor.readOnly && <DeleteStepButton nodes={editor.nodes} />}
          </Controls>
        </ReactFlow>
      </div>
      {menu && <FlowContextMenu target={menu} onClose={closeMenu} />}

      {/* Always in the page, so a screen reader reads out each new refusal. */}
      <div role="status">{editor.refusedLink && <p className="message error">{editor.refusedLink}</p>}</div>
    </div>
  )
}
