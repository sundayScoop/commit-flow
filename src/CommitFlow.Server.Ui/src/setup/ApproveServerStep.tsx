import { useEffect, useEffectEvent, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { getSetupStep } from '../api/commitflow/setup.ts'
import type { ChangeRequest } from '../api/tidecloak/changeRequests.ts'
import { useEnclaveSigner } from '../api/tidecloak/useEnclaveSigner.ts'
import { useTideCloakAdmin } from '../api/tidecloak/useTideCloakAdmin.ts'
import { errorText } from '../components/errorText.ts'
import LoadingBar from '../components/LoadingBar.tsx'
import { useAction } from '../hooks/useAction.ts'
import { usePolling } from '../hooks/usePolling.ts'
import { href } from '../routing/href.ts'
import { approveServer, listServerApprovals, serverApprovalLabel } from './serverApprovals.ts'
import SetupError from './SetupError.tsx'
import StepError from './StepError.tsx'

// The last step, and the first thing the new Tide admin does: they sign in with Tide and approve the server.
export default function ApproveServerStep() {
  const { authenticated, isInitializing, initError, login } = useTideCloak()

  if (initError) return <SetupError>Could not start TideCloak: {initError.message}</SetupError>
  if (isInitializing) return <LoadingBar />
  if (authenticated) return <Approve />
  return (
    <div className="page-form">
      <p className="message">You're the Tide admin now. Sign in with your Tide account to approve the last requests.</p>
      <button className="btn btn-primary" onClick={() => void login()}>Sign in with Tide</button>
    </div>
  )
}

function Approve() {
  const admin = useTideCloakAdmin()
  const sign = useEnclaveSigner()
  const [requests, setRequests] = useState<ChangeRequest[]>([])
  const load = useAction(() => listServerApprovals(admin), { onDone: setRequests })
  const approve = useAction(() => approveServer(admin, requests, sign), { onDone: () => setRequests([]) })

  const loadFirst = useEffectEvent(() => void load.run(undefined))
  useEffect(() => loadFirst(), [])
  // The server asks for its certificate as it starts, which may be after this page has loaded, or even after the
  // first approval. So this never stops looking, except while approving.
  usePolling(async () => {
    await load.run(undefined)
  }, { active: !approve.running, intervalMs: 3000 })

  // The server collects its certificate once it's approved, and tries it out. That is the end of setup.
  const [connectError, setConnectError] = useState<unknown>(null)
  usePolling(async () => {
    try {
      if (await getSetupStep() === 'Done') window.location.replace(href('/home'))
      setConnectError(null)
    } catch (error) {
      setConnectError(error)
    }
  }, { active: true, intervalMs: 1500 })

  if (approve.state.status === 'done' && requests.length === 0) {
    return (
      <div className="page-form">
        <p className="message" role="status">Approved. Waiting for the server to connect...</p>
        <LoadingBar />
        {connectError !== null && <SetupError>{errorText(connectError)}</SetupError>}
      </div>
    )
  }

  return (
    <div className="page-form">
      {requests.length === 0 ? (
        <p className="message" role="status">Waiting for the server's requests...</p>
      ) : (
        <>
          <p className="message">Approve these so the Commit Flow server can connect to TideCloak:</p>
          <ul className="setup-approvals">
            {requests.map(request => <li key={request.id}>{serverApprovalLabel(request)}</li>)}
          </ul>
          <button className="btn btn-primary" aria-disabled={approve.running} onClick={() => void approve.run(undefined)}>
            {approve.running ? 'Approving...' : 'Approve'}
          </button>
        </>
      )}
      <StepError state={approve.state.status === 'failed' ? approve.state : load.state} />
    </div>
  )
}
