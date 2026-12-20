import { usePendingCount } from './usePendingCount.ts'

type Urgency = 'low' | 'medium' | 'high'

// The count on the Approvals link in the side menu: how many changes are waiting for approval, coloured by how
// big the pile is. Hidden at zero, and while the count is unknown.
export default function ApprovalsBadge() {
  const count = usePendingCount()
  if (!count) return null

  return (
    <>
      <span className={`side-nav-badge side-nav-badge-${urgency(count)}`} aria-hidden="true">{count > 99 ? '99+' : count}</span>
      <span className="visually-hidden">, {count} waiting</span>
    </>
  )
}

// 1-3 waiting: green. 4-7: orange. 8 or more: red.
function urgency(count: number): Urgency {
  if (count <= 3) return 'low'
  if (count <= 7) return 'medium'
  return 'high'
}
