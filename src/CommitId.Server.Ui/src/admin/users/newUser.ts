// The Add User form's rules, independent of any screen: what it accepts, and what it sends TideCloak.
import type { NewTideCloakUser } from '../../api/tidecloak/users.ts'
import type { SelectOption } from '../../components/SelectField.tsx'
import type { FieldErrors } from '../../hooks/useForm.ts'

export type UserStatus = 'enabled' | 'disabled'

export const USER_STATUS_OPTIONS: readonly SelectOption<UserStatus>[] = [
  { value: 'enabled', label: 'Enabled' },
  { value: 'disabled', label: 'Disabled' },
]

/** The form's fields, as typed. */
export type NewUserFields = {
  /** Full name, e.g. "Mary Ann Smith". Optional. */
  name: string
  username: string
  /** Optional. */
  email: string
  status: UserStatus
}

export const EMPTY_NEW_USER: NewUserFields = { name: '', username: '', email: '', status: 'enabled' }

// Deliberately loose: TideCloak has the final say. This only catches typing slips before a round trip.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What's wrong with each field, if anything (for useForm). */
export function validateNewUser(fields: NewUserFields): FieldErrors<NewUserFields> {
  const username = fields.username.trim()
  const email = fields.email.trim()
  return {
    username: !username ? 'Enter a username.' : /\s/.test(username) ? "A username can't contain spaces." : null,
    email: email && !EMAIL.test(email) ? 'Enter an email address like name@example.com.' : null,
  }
}

/**
 * The user to create. TideCloak keeps a first and a last name, so the name is split at its first space:
 * "Mary Ann Smith" becomes first name "Mary", last name "Ann Smith". Empty fields are left out.
 */
export function toNewTideCloakUser(fields: NewUserFields): NewTideCloakUser {
  const [firstName = '', ...rest] = fields.name.trim().split(/\s+/)
  const lastName = rest.join(' ')
  const email = fields.email.trim()
  return {
    username: fields.username.trim(),
    ...(firstName && { firstName }),
    ...(lastName && { lastName }),
    ...(email && { email }),
    enabled: fields.status === 'enabled',
  }
}
