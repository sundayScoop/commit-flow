import { useState } from 'react'
import { flowStartingWith, type TriggerFlowRequest } from '../triggerFlow.ts'
import { ACTIONS } from '../flow.ts'
import TriggerFlowEditorPage from './TriggerFlowEditorPage.tsx'

type CreateTriggerFlowPageProps = {
  /** The request the flow starts with; null for one with no role connected yet. */
  request: TriggerFlowRequest | null
  /** The repo whose roles can be connected; null for every role. */
  repoName: string | null
}

// The Create Trigger Flow page.
export default function CreateTriggerFlowPage({ request, repoName }: CreateTriggerFlowPageProps) {
  // Once: the steps' ids are new each time.
  const [initialFlow] = useState(() => flowStartingWith(request))
  const title = request ? (
    <>
      Create <span className="heading-highlight">{ACTIONS[request.action].label}</span> Trigger Flow for Role{' '}
      <span className="heading-highlight">{request.role}</span>
    </>
  ) : 'Create Trigger Flow'
  return <TriggerFlowEditorPage title={title} initialFlow={initialFlow} repoName={repoName} />
}
