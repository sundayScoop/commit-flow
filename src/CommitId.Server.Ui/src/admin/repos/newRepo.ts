// The Add Repo form's rules, independent of any screen: what it accepts, and what it sends the server.
import type { NewRepo } from '../../api/commitid/repos.ts'
import type { FieldErrors } from '../../hooks/useForm.ts'
import { validateRepoName } from './repo.ts'

/** What's wrong with each field, if anything (for useForm). */
export function validateNewRepo(fields: NewRepo): FieldErrors<NewRepo> {
  return {
    name: validateRepoName(fields.name.trim()),
    url: fields.url.trim() ? null : 'Enter the repository URL.',
  }
}

/** The repository to add. Expects fields validateNewRepo accepts. */
export function toNewRepo(fields: NewRepo): NewRepo {
  return { name: fields.name.trim(), url: fields.url.trim() }
}
