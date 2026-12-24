import { useState } from 'react'
import { newFlow } from '../triggerFlow.ts'
import TriggerFlowEditorPage from './TriggerFlowEditorPage.tsx'

type CreateTriggerFlowPageProps = {
  /** The repo whose roles can be connected; null for every role. */
  repoName: string | null
}

// The Create Trigger Flow page.
export default function CreateTriggerFlowPage({ repoName }: CreateTriggerFlowPageProps) {
  // Once: the steps' ids are new each time.
  const [initialFlow] = useState(newFlow)
  return <TriggerFlowEditorPage title="Create Trigger Flow" initialFlow={initialFlow} repoName={repoName} />
}
