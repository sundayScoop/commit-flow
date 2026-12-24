import { errorText } from '../components/errorText.ts'
import type { ActionState } from '../hooks/useAction.ts'

// Why a step failed, if it did.
export default function StepError({ state }: { state: ActionState<never, unknown> | ActionState<unknown, unknown> }) {
  if (state.status !== 'failed') return null
  return <p className="message error" role="alert">{errorText(state.error)}</p>
}
