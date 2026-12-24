import { useEffect, useEffectEvent, useState } from 'react'
import { finishSetup, getSetupStep } from '../api/commitflow/setup.ts'
import LoadingBar from '../components/LoadingBar.tsx'
import { useAction } from '../hooks/useAction.ts'
import { usePolling } from '../hooks/usePolling.ts'
import SetupError from './SetupError.tsx'
import StepError from './StepError.tsx'

// How long the server may take to start as the app before something is probably wrong.
const RESTART_MS = 60_000

// Needs nothing from the user, so it starts by itself. The server restarts as the app at the end.
export default function FinishStep({ onDone }: { onDone: () => void }) {
  const finish = useAction(finishSetup)
  const start = useEffectEvent(() => void finish.run(undefined))
  useEffect(() => start(), [])

  // Also after a failure: the answer may have been lost, or another tab may be doing the work.
  usePolling(async () => {
    const step = await getSetupStep()
    // A full load, as TideCloak starts with the page
    if (step === 'ApproveServer' || step === 'Done') window.location.reload()
    else if (step !== 'Finish') onDone()
  }, { active: !finish.running, intervalMs: 1500 })

  const isRestarting = finish.state.status === 'done'
  const [isOverdue, setIsOverdue] = useState(false)
  useEffect(() => {
    if (!isRestarting) return
    const timer = window.setTimeout(() => setIsOverdue(true), RESTART_MS)
    return () => window.clearTimeout(timer)
  }, [isRestarting])

  if (finish.state.status === 'failed') {
    return (
      <div className="page-form">
        <button className="btn btn-primary" onClick={() => void finish.run(undefined)}>Try again</button>
        <StepError state={finish.state} />
      </div>
    )
  }

  return (
    <div className="page-form">
      <p className="message" role="status">
        Turning on governance, making you the Tide admin and removing the default password. This can take a few minutes:
        keep this page open.
      </p>
      <LoadingBar />
      {isOverdue && (
        <SetupError>The realm is ready, but the Commit Flow server hasn't started again. Its log says why.</SetupError>
      )}
    </div>
  )
}
