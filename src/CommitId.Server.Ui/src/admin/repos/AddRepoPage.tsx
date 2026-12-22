import type { FormEvent } from 'react'
import { addRepo, type NewRepo } from '../../api/commitid/repos.ts'
import { HttpError } from '../../api/httpClient.ts'
import { useHttpClient } from '../../api/useHttpClient.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import SubmitButton from '../../components/SubmitButton.tsx'
import TextField from '../../components/TextField.tsx'
import { useAction } from '../../hooks/useAction.ts'
import { useForm } from '../../hooks/useForm.ts'
import { href } from '../../routing/href.ts'
import { toNewRepo, validateNewRepo } from './newRepo.ts'

type AddRepoPageProps = {
  /** The name to start with, e.g. one just searched for (see repoHrefs.ts); '' for none. */
  initialName: string
}

// The page at /admin-dashboard/repos/new, opened from Add Repo on the Git Repos page: a new repo's name and URL.
export default function AddRepoPage({ initialName }: AddRepoPageProps) {
  return (
    <main className="page">
      <a className="back-link" href={href('/admin-dashboard/repos')}>Back to Git Repos</a>
      <h1>Add repo</h1>
      <AddRepoForm initialName={initialName} />
    </main>
  )
}

function AddRepoForm({ initialName }: AddRepoPageProps) {
  const server = useHttpClient('')
  const save = useAction((repo: NewRepo) => addRepo(server, repo))
  const form = useForm<NewRepo>({ name: initialName, url: '' }, validateNewRepo)

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fields = form.validated()
    if (!fields) return
    const end = await save.run(toNewRepo(fields))
    if (end?.status === 'done') {
      form.reset() // ready for the next one
      form.set('name', '') // not the name the page started with, which is added now
    }
  }

  return (
    <form className="page-form" aria-label="Add repo" noValidate onSubmit={e => void submit(e)}>
      <TextField
        label="Repository name"
        name="repo-name"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        autoFocus
        {...form.field('name')}
      />
      <TextField
        label="Repository URL"
        name="repo-url"
        placeholder="e.g. https://github.com/my-org/my-repo.git"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        {...form.field('url')}
      />

      <SubmitButton busy={save.running} busyLabel="Saving...">Save</SubmitButton>
      {save.state.status === 'done' && <p className="message" role="status">Added {save.state.input.name}.</p>}
      {save.state.status === 'failed' && (
        save.state.error instanceof HttpError && save.state.error.status === 409
          ? <p className="message error" role="alert">A repo named {save.state.input.name} already exists.</p>
          : (
            <ApiErrorMessage
              error={save.state.error}
              action={`add ${save.state.input.name}`}
              forbidden="Your account can't add repos."
            />
          )
      )}
    </form>
  )
}
