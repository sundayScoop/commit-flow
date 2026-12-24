import { usePendingCount } from './usePendingCount.ts'

type Urgency = 'low' | 'medium' | 'high'

// The number of changes waiting for approval, on the Approvals menu link.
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
