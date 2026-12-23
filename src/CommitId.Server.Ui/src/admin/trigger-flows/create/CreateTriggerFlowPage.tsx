import { useState } from 'react'
import { href } from '../../../routing/href.ts'
import RolesBackLink from '../../roles/RolesBackLink.tsx'
import { flowStartingWith, type TriggerFlowRequest } from '../triggerFlow.ts'
import { ACTION_NAMES } from '../flow.ts'
import TriggerFlowEditorPage from './TriggerFlowEditorPage.tsx'

// The Create Trigger Flow page. A trigger flow is always created for a request (a role, a place and an action), given
// in the URL.
export default function CreateTriggerFlowPage({ request }: { request: TriggerFlowRequest | null }) {
  return request ? <NewTriggerFlowPage request={request} /> : <NoRequestPage />
}

function NewTriggerFlowPage({ request }: { request: TriggerFlowRequest }) {
  // Once: the steps' ids are new each time.
  const [initialFlow] = useState(() => flowStartingWith(request))
  const title = (
    <>
      Create <span className="heading-highlight">{ACTION_NAMES[request.action]}</span> Trigger Flow for Role{' '}
      <span className="heading-highlight">{request.role}</span>
    </>
  )
  return <TriggerFlowEditorPage title={title} initialFlow={initialFlow} />
}

function NoRequestPage() {
  return (
    <main className="page">
      <RolesBackLink />
      <h1>Create trigger flow</h1>
      <p className="message">
        A trigger flow is created for a role: choose Create Trigger Flow beside it on the{' '}
        <a href={href('/admin-dashboard/roles')}>Roles page</a>.
      </p>
    </main>
  )
}
