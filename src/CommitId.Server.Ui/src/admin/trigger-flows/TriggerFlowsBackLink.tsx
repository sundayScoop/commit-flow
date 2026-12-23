import { href } from '../../routing/href.ts'

// The link back to the Trigger Flows page.
export default function TriggerFlowsBackLink() {
  return <a className="back-link" href={href('/admin-dashboard/trigger-flows')}>Back to Trigger Flows</a>
}
