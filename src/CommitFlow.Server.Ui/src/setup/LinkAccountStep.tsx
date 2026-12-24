import { useEffect, useEffectEvent } from 'react'
import { createSetupLink, getSetupStep } from '../api/commitflow/setup.ts'
import { useAction } from '../hooks/useAction.ts'
import { usePolling } from '../hooks/usePolling.ts'
import StepError from './StepError.tsx'

// Sends the user to Tide in a new tab, and moves on by itself once they have linked their account.
export default function LinkAccountStep({ onDone }: { onDone: () => void }) {
  const link = useAction(createSetupLink)
  const start = useEffectEvent(() => void link.run(undefined))
  useEffect(() => start(), [])

  usePolling(async () => {
    if (await getSetupStep() !== 'LinkAccount') onDone()
  }, { active: link.state.status === 'done', intervalMs: 2000 })

  return (
    <div className="page-form">
      <p className="message">
        Create a Tide account, or use one you have. It becomes the admin account, and replaces the default password.
      </p>
      {link.state.status === 'done' ? (
        <>
          <a className="btn btn-primary" href={link.state.result} target="_blank" rel="noreferrer">Open Tide</a>
          <p className="message" role="status">Come back to this tab when you're done. Setup carries on by itself.</p>
        </>
      ) : link.state.status === 'failed' ? (
        <button className="btn btn-primary" onClick={() => void link.run(undefined)}>Try again</button>
      ) : null}
      <StepError state={link.state} />
    </div>
  )
}
