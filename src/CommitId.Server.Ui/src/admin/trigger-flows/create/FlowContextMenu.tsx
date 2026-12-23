import { useEffect, useRef } from 'react'
import { useReactFlow, type Edge } from '@xyflow/react'
import LineIcon from '../../../components/LineIcon.tsx'
import type { FlowNode } from './flowGraph.ts'

/** What was right-clicked, and where in the window. */
export type FlowMenuTarget = { x: number; y: number } & ({ node: FlowNode } | { edge: Edge })

type FlowContextMenuProps = {
  target: FlowMenuTarget
  onClose: () => void
}

// The right-click menu of a step or an arrow. It closes on Escape, on scrolling, and on a click anywhere else.
export default function FlowContextMenu({ target, onClose }: FlowContextMenuProps) {
  const { deleteElements } = useReactFlow()
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function closeOnPress(e: PointerEvent) {
      if (!menu.current?.contains(e.target as Element)) onClose()
    }
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    // Capturing, as React Flow stops some of these events from bubbling up.
    window.addEventListener('pointerdown', closeOnPress, true)
    window.addEventListener('keydown', closeOnEscape, true)
    window.addEventListener('scroll', onClose, true)
    window.addEventListener('resize', onClose)
    return () => {
      window.removeEventListener('pointerdown', closeOnPress, true)
      window.removeEventListener('keydown', closeOnEscape, true)
      window.removeEventListener('scroll', onClose, true)
      window.removeEventListener('resize', onClose)
    }
  }, [onClose])

  const isStep = 'node' in target

  function remove() {
    // Deleting a step deletes its arrows too.
    void deleteElements(isStep ? { nodes: [target.node] } : { edges: [target.edge] })
    onClose()
  }

  return (
    <div ref={menu} className="flow-menu" role="menu" style={{ left: target.x, top: target.y }}>
      <button
        className="flow-menu-item"
        type="button"
        role="menuitem"
        autoFocus
        // The request has to stay.
        disabled={isStep && target.node.deletable === false}
        onClick={remove}
      >
        <LineIcon name={isStep ? 'bin' : 'disconnect'} />
        {isStep ? 'Delete' : 'Disconnect'}
      </button>
    </div>
  )
}
