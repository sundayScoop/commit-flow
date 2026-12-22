import { useState } from 'react'
import { href } from '../../../routing/href.ts'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import { flowStartingWith, type PolicyRequest } from '../policy.ts'
import { ACTION_NAMES } from '../policyFlow.ts'
import PolicyEditorPage from './PolicyEditorPage.tsx'

// The page at /admin-dashboard/policies/new?role=<role>&repo=<repo>&action=<action> (no repo for a global role), opened
// from Create Policy beside a role with no policy for an action (RolePolicyCell.tsx, policyHrefs.ts). Its flow starts as
// that request linked to an Execute step: add any approvals, and save it. Opened without a role and an action, there's
// nothing to create.
export default function CreatePolicyPage({ request }: { request: PolicyRequest | null }) {
  return request ? <NewPolicyPage request={request} /> : <NoRequestPage />
}

function NewPolicyPage({ request }: { request: PolicyRequest }) {
  // Once: the steps' ids are new each time.
  const [initialFlow] = useState(() => flowStartingWith(request))
  const title = (
    <>
      Create <span className="heading-highlight">{ACTION_NAMES[request.action]}</span> Policy for Role{' '}
      <span className="heading-highlight">{request.role}</span>
    </>
  )
  return <PolicyEditorPage title={title} initialFlow={initialFlow} />
}

function NoRequestPage() {
  return (
    <main className="page">
      <RolesBackLink />
      <h1>Create policy</h1>
      <p className="message">
        A policy is created for a role: choose Create Policy beside it on the{' '}
        <a href={href('/admin-dashboard/roles')}>Roles page</a>.
      </p>
    </main>
  )
}
