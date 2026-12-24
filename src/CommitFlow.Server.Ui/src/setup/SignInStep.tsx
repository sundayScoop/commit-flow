import type { FormEvent } from 'react'
import { signInToSetup } from '../api/commitflow/setup.ts'
import SubmitButton from '../components/SubmitButton.tsx'
import TextField from '../components/TextField.tsx'
import { useAction } from '../hooks/useAction.ts'
import { useForm } from '../hooks/useForm.ts'
import StepError from './StepError.tsx'

// The user the realm comes with (importConfigs/commitflow-realm.json). Development only, and gone once setup is done.
const DEFAULT_ADMIN = { username: 'admin', password: 'pass' }

export default function SignInStep({ onDone }: { onDone: () => void }) {
  const signIn = useAction(signInToSetup, { onDone })
  const form = useForm(DEFAULT_ADMIN, ({ username, password }) => ({
    username: username.trim() ? null : 'Enter the username.',
    password: password ? null : 'Enter the password.',
  }))

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (fields) void signIn.run({ ...fields, username: fields.username.trim() })
  }

  return (
    <form className="page-form" noValidate onSubmit={submit}>
      <p className="message">
        This is the default admin account: <strong>{DEFAULT_ADMIN.username}</strong> / <strong>{DEFAULT_ADMIN.password}</strong>.
        Setup replaces its password with your Tide account.
      </p>
      <TextField label="Username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} autoFocus {...form.field('username')} />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" {...form.field('password')} />
      <SubmitButton busy={signIn.running} busyLabel="Signing in...">Sign in</SubmitButton>
      <StepError state={signIn.state} />
    </form>
  )
}
