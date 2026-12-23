import { ControlButton, useReactFlow } from '@xyflow/react'
import LineIcon from '../../../components/LineIcon.tsx'
import type { FlowNode } from './flowGraph.ts'

// Deletes the selected step, and its links. Greyed when none is selected, or only the request, which has to stay.
export default function DeleteStepButton({ nodes }: { nodes: readonly FlowNode[] }) {
  const { deleteElements } = useReactFlow()
  const selected = nodes.filter(node => node.selected && node.deletable !== false)

  return (
    <ControlButton
      className="flow-delete"
      title="Delete selected step"
      aria-label="Delete selected step"
      disabled={selected.length === 0}
      onClick={() => void deleteElements({ nodes: selected })}
    >
      <LineIcon name="bin" />
    </ControlButton>
  )
}
