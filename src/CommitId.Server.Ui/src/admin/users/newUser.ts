// The Add User form's rules.
import type { NewTideCloakUser } from '../../api/tidecloak/users.ts'
import type { FieldErrors } from '../../hooks/useForm.ts'

/** The form's fields, as typed. */
export type NewUserFields = {
  /** Full name, e.g. "Mary Ann Smith". Optional. */
  name: string
  username: string
  /** Optional. */
  email: string
  /** Optional. */
  developerEmail: string
}

export const EMPTY_NEW_USER: NewUserFields = { name: '', username: '', email: '', developerEmail: '' }

// Deliberately loose: it only catches typos, and TideCloak has the final say.
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** What's wrong with each field, if anything (for useForm). */
export function validateNewUser(fields: NewUserFields): FieldErrors<NewUserFields> {
  const username = fields.username.trim()
  return {
    username: !username ? 'Enter a username.' : /\s/.test(username) ? "A username can't contain spaces." : null,
    email: optionalEmailError(fields.email),
    developerEmail: optionalEmailError(fields.developerEmail),
  }
}

function optionalEmailError(typed: string): string | null {
  const email = typed.trim()
  return email && !EMAIL.test(email) ? 'Enter an email address like name@example.com.' : null
}

/** The user to create. The name is split at its first space, as TideCloak keeps first and last names. */
export function toNewTideCloakUser(fields: NewUserFields): NewTideCloakUser {
  const [firstName = '', ...rest] = fields.name.trim().split(/\s+/)
  const lastName = rest.join(' ')
  const email = fields.email.trim()
  const developerEmail = fields.developerEmail.trim()
  return {
    username: fields.username.trim(),
    ...(firstName && { firstName }),
    ...(lastName && { lastName }),
    ...(email && { email }),
    ...(developerEmail && { developerEmail }),
    enabled: true,
  }
}