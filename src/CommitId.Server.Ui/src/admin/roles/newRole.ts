import type { FieldErrors } from '../../hooks/useForm.ts'
import { automaticDescriptionExample, validateRoleName, type NewRoles, type RoleScope } from './role.ts'

// The Add Role page's fields and rules, apart from the view. No React in here.

/** Where the role applies: in the repositories picked ('repo'), or in every one ('global'). */
export type AppliesTo = RoleScope['kind']

/** The form's fields, as typed. */
export type NewRoleFields = {
  name: string
  /** Optional: left empty, each role gets its automatic description. */
  description: string
  appliesTo: AppliesTo
  /** The repositories picked. Kept while 'global' is chosen, for switching back. */
  repos: readonly string[]
}

/** The form, empty but for the repo the page was opened from, if any, picked already. */
export function emptyNewRole(repoName: string | null): NewRoleFields {
  return { name: '', description: '', appliesTo: 'repo', repos: repoName ? [repoName] : [] }
}

export function validateNewRole(fields: NewRoleFields): FieldErrors<NewRoleFields> {
  return {
    name: validateRoleName(fields.name.trim()),
    repos: fields.appliesTo === 'repo' && fields.repos.length === 0 ? 'Pick at least one repository.' : null,
  }
}

/** The roles to create, from valid fields. */
export function toNewRoles(fields: NewRoleFields): NewRoles {
  return { name: fields.name.trim(), description: fields.description.trim(), scopes: scopesOf(fields) }
}

/** The Description field's placeholder: what the role gets if it's left empty. */
export function descriptionPlaceholder(fields: NewRoleFields): string | null {
  return automaticDescriptionExample(fields.name.trim(), scopesOf(fields))
}

function scopesOf({ appliesTo, repos }: NewRoleFields): RoleScope[] {
  return appliesTo === 'global' ? [{ kind: 'global' }] : repos.map(repoName => ({ kind: 'repo', repoName }))
}
