import { manageTriggerFlowHref } from './triggerFlowHrefs.ts'
import { triggerFlowLabel, type TriggerFlow, type TriggerFlowRequest } from './triggerFlow.ts'

type ManageTriggerFlowLinkProps = {
  /** A role, where it applies, asking for an action: the trigger flow to manage is the one for it. */
  request: TriggerFlowRequest
  /** Every trigger flow (useTriggerFlows), to find it in. */
  triggerFlows: readonly TriggerFlow[]
}

// Opens the trigger flow for a request, or Create Trigger Flow if it has none.
export default function ManageTriggerFlowLink({ request, triggerFlows }: ManageTriggerFlowLinkProps) {
  return (
    <a className="btn btn-secondary btn-small" href={manageTriggerFlowHref(triggerFlows, request)}>
      Manage Trigger Flow
      <span className="visually-hidden">: {triggerFlowLabel(request)}</span>
    </a>
  )
}
