import { useEffect, type ReactNode } from 'react'
import { getSetupStep, type SetupStep } from '../api/commitflow/setup.ts'
import { errorText } from '../components/errorText.ts'
import LoadingBar from '../components/LoadingBar.tsx'
import { useLoad } from '../hooks/useLoad.ts'
import { href } from '../routing/href.ts'
import { normalizePath } from '../routing/route.ts'
import SetupPage from './SetupPage.tsx'

type SetupGateProps = {
  /** Puts TideCloak around a page. Only used once setup has made its config. */
  withTideCloak: (page: ReactNode) => ReactNode
  /** The app, shown once setup is done. */
  children: ReactNode
}

// Until Commit Flow is set up, every page leads to the setup page.
export default function SetupGate({ withTideCloak, children }: SetupGateProps) {
  const { state, reload } = useLoad(getSetupStep, { loadInitially: true })

  if (state.status === 'loading') return <LoadingBar />
  if (state.status === 'failed') {
    return (
      <main className="page">
        <h1>Commit Flow</h1>
        <p className="message error" role="alert">Could not start: {errorText(state.error)}</p>
        <button className="btn btn-primary" onClick={reload}>Try again</button>
      </main>
    )
  }

  const step = state.data
  const onSetupPage = normalizePath(window.location.pathname) === href('/setup')
  if (step === 'Done') return onSetupPage ? <Redirect to={href('/home')} /> : withTideCloak(children)
  if (!onSetupPage) return <Redirect to={href('/setup')} />

  const page = <SetupPage step={step} onStepDone={reload} />
  return appIsRunning(step) ? withTideCloak(page) : page
}

function appIsRunning(step: SetupStep): boolean {
  return step === 'ApproveServer' || step === 'Done'
}

function Redirect({ to }: { to: string }) {
  useEffect(() => window.location.replace(to), [to])
  return null
}
