import type { ReactNode } from 'react'
import { HttpError } from '../../api/httpClient.ts'
import { isBlockedByPendingChangeRequest, type WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import type { ActionState } from '../../hooks/useAction.ts'
import PendingApprovalMessage from './PendingApprovalMessage.tsx'

export type WriteOutcomeMessageProps<Input> = {
  /** The action's state, from useAdminAction. Nothing shows while idle or running. */
  state: ActionState<Input, WriteOutcome>
  /** The change was made. Each message is given what the action ran with, e.g. the new name. */
  applied: (input: Input) => ReactNode
  /** The change waits for approval (TideCloak governance). Shown with a "Go to Approvals" link. */
  pending: (input: Input) => ReactNode
  /**
   * TideCloak refused it until a change request waiting for approval is approved or denied
   * (isBlockedByPendingChangeRequest): what to do first. Shown, not as an error, with a "Go to Approvals" link. Left
   * out, it shows as any other error.
   */
  blocked?: (input: Input) => ReactNode
  /** TideCloak answered 409: it exists already. Left out, a 409 shows as any other error. */
  conflict?: (input: Input) => ReactNode
  /** For any other failure, completing "Could not ...", e.g. "add commit-id". */
  failedAction: (input: Input) => string
  /** For a 403: what the account can't do and the role it needs (see missingRoleMessage). */
  forbidden: string
}

// How an admin write went: made, waiting for approval, held up by another change waiting for approval, already
// there, or why it failed. Every form or button that changes something in TideCloak shows its result with this.
export default function WriteOutcomeMessage<Input>({
  state,
  applied,
  pending,
  blocked,
  conflict,
  failedAction,
  forbidden,
}: WriteOutcomeMessageProps<Input>) {
  switch (state.status) {
    case 'idle':
    case 'running':
      return null
    case 'done':
      return state.result === 'applied'
        ? <p className="message" role="status">{applied(state.input)}</p>
        : <PendingApprovalMessage>{pending(state.input)}</PendingApprovalMessage>
    case 'failed':
      // Before `conflict`: this is a 409 too, but nothing exists already.
      if (blocked && isBlockedByPendingChangeRequest(state.error)) {
        return <PendingApprovalMessage warning>{blocked(state.input)}</PendingApprovalMessage>
      }
      if (conflict && state.error instanceof HttpError && state.error.status === 409) {
        return <p className="message error" role="alert">{conflict(state.input)}</p>
      }
      return <ApiErrorMessage error={state.error} action={failedAction(state.input)} forbidden={forbidden} />
  }
}
