import type { FormEvent } from 'react'
import { getLicense } from '../api/commitflow/setup.ts'
import CheckboxField from '../components/CheckboxField.tsx'
import SubmitButton from '../components/SubmitButton.tsx'
import TextField from '../components/TextField.tsx'
import { useAction } from '../hooks/useAction.ts'
import { useForm } from '../hooks/useForm.ts'
import StepError from './StepError.tsx'

// Deliberately loose: it only catches typos.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LicenseStep({ onDone }: { onDone: () => void }) {
  const license = useAction(getLicense, { onDone })
  const form = useForm({ email: '', acceptTerms: false }, ({ email, acceptTerms }) => ({
    email: EMAIL.test(email.trim()) ? null : 'Enter an email address like name@example.com.',
    acceptTerms: acceptTerms ? null : 'Agree to the terms to continue.',
  }))

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (fields) void license.run({ ...fields, email: fields.email.trim() })
  }

  return (
    <form className="page-form" noValidate onSubmit={submit}>
      <p className="message">Your email manages the free Tide license, and goes on your admin account.</p>
      <TextField label="Email" name="email" type="email" autoComplete="email" spellCheck={false} autoFocus {...form.field('email')} />
      <CheckboxField
        label={<>I agree to Tide's <a href="https://tide.org/legal" target="_blank" rel="noreferrer">Terms & Conditions</a></>}
        {...form.field('acceptTerms')}
      />
      <SubmitButton busy={license.running} busyLabel="Getting your license...">Get license</SubmitButton>
      {license.running && <p className="message" role="status">Creating this realm's keys on the Tide network. This can take a minute.</p>}
      <StepError state={license.state} />
    </form>
  )
}
