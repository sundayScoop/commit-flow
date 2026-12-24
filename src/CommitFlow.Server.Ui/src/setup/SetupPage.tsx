import type { SetupStep } from '../api/commitflow/setup.ts'
import ApproveServerStep from './ApproveServerStep.tsx'
import FinishStep from './FinishStep.tsx'
import LicenseStep from './LicenseStep.tsx'
import LinkAccountStep from './LinkAccountStep.tsx'
import SetupHelp from './SetupHelp.tsx'
import SignInStep from './SignInStep.tsx'

// The steps as listed on the page.
const STEPS: { step: SetupStep; label: string }[] = [
  { step: 'SignIn', label: 'Sign in' },
  { step: 'License', label: 'Tide license' },
  { step: 'LinkAccount', label: 'Tide account' },
  { step: 'Finish', label: 'Secure the realm' },
  { step: 'ApproveServer', label: 'Approve the server' },
]

type SetupPageProps = {
  step: SetupStep
  /** Finds out what's next. */
  onStepDone: () => void
}

// First-time setup, one step at a time. The server works out the step, so a reload carries on where it was.
export default function SetupPage({ step, onStepDone }: SetupPageProps) {
  return (
    <main className="page">
      <h1>Set up Commit Flow</h1>
      <ol className="setup-steps">
        {STEPS.map(item => (
          <li key={item.step} aria-current={item.step === step ? 'step' : undefined}>{item.label}</li>
        ))}
      </ol>
      <CurrentStep step={step} onStepDone={onStepDone} />
      <SetupHelp />
    </main>
  )
}

function CurrentStep({ step, onStepDone }: SetupPageProps) {
  switch (step) {
    case 'SignIn': return <SignInStep onDone={onStepDone} />
    case 'License': return <LicenseStep onDone={onStepDone} />
    case 'LinkAccount': return <LinkAccountStep onDone={onStepDone} />
    case 'Finish': return <FinishStep onDone={onStepDone} />
    case 'ApproveServer': return <ApproveServerStep />
    case 'Done': return null
  }
}
