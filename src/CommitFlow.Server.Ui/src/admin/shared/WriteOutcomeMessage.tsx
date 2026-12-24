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
  /** What to say when another pending change has to be settled first. Left out, it shows as an error. */
  blocked?: (input: Input) => ReactNode
  /** TideCloak answered 409: it exists already. Left out, a 409 shows as any other error. */
  conflict?: (input: Input) => ReactNode
  /** For any other failure, completing "Could not ...", e.g. "add alice". */
  failedAction: (input: Input) => string
  /** For a 403: what the account can't do and the role it needs (see missingRoleMessage). */
  forbidden: string
}

// Says how an admin write went.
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
