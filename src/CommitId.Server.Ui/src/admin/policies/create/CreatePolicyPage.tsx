import { ReactFlowProvider } from '@xyflow/react'
import { useState } from 'react'
import { href } from '../../../routing/href.ts'
import { flowStartingWith, type PolicyRequest } from '../policy.ts'
import PolicyEditor from './PolicyEditor.tsx'

// The page at /admin-dashboard/policies/new?role=<role>&repo=<repo>&action=<action> (no repo for a global role), opened
// from Set Policy for a role with no policy for an action (RolePolicyCell.tsx, policyHrefs.ts): a policy is only created
// for a role in one place. Its flow starts with
// that request, which stays in place and can't be deleted; draw the rest, and save it (SavePolicyButton). Opened
// without a role and an action, there's nothing to create.
export default function CreatePolicyPage({ request }: { request: PolicyRequest | null }) {
  return request ? <NewPolicyEditor request={request} /> : <NoRequestPage />
}

function NewPolicyEditor({ request }: { request: PolicyRequest }) {
  // Once: a new request step's id is new each time.
  const [initialFlow] = useState(() => flowStartingWith(request))

  return (
    <main className="page flow-page">
      <ReactFlowProvider>
        <PolicyEditor title="Create policy" initialFlow={initialFlow} />
      </ReactFlowProvider>
    </main>
  )
}

function NoRequestPage() {
  return (
    <main className="page">
      <a className="back-link" href={href('/admin-dashboard/policies')}>Back to Policies</a>
      <h1>Create policy</h1>
      <p className="message">
        A policy is created for a role: choose Set policy beside it on the{' '}
        <a href={href('/admin-dashboard/roles')}>Roles page</a>.
      </p>
    </main>
  )
}
