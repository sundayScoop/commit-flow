import { useId } from 'react'
import GoToApprovalsLink from '../../shared/GoToApprovalsLink.tsx'

// Says why a pending trigger flow can't be changed, where Add a step would be.
export default function PendingPanel() {
  const headingId = useId()
  return (
    <section className="flow-panel" aria-labelledby={headingId}>
      <h2 id={headingId} className="flow-panel-title">Waiting for approval</h2>
      <p className="message">This trigger flow is pending, so it can't be changed until it's approved.</p>
      <GoToApprovalsLink />
    </section>
  )
}
