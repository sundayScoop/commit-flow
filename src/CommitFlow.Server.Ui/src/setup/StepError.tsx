import { errorText } from '../components/errorText.ts'
import type { ActionState } from '../hooks/useAction.ts'
import SetupError from './SetupError.tsx'

// Why a step failed, if it did.
export default function StepError({ state }: { state: ActionState<never, unknown> | ActionState<unknown, unknown> }) {
  if (state.status !== 'failed') return null
  return <SetupError>{errorText(state.error)}</SetupError>
}
