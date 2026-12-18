import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import { PopoverForm } from '../../components/Popover.tsx'
import SubmitButton from '../../components/SubmitButton.tsx'
import TextField from '../../components/TextField.tsx'
import { useForm } from '../../hooks/useForm.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import CreateRepoMessage from './CreateRepoMessage.tsx'
import { validateRepoName } from './repo.ts'
import { createRepo } from './reposApi.ts'

// The Add Repo popover: name a new repository and add it. Stays open afterwards, so several can be added in a row.
export default function AddRepoForm({ onAdded }: { onAdded: (outcome: WriteOutcome) => void }) {
  const create = useAdminAction(createRepo, { onDone: onAdded })
  const form = useForm({ name: '' }, ({ name }) => ({ name: validateRepoName(name.trim()) }))

  async function add() {
    const fields = form.validated()
    if (!fields) return
    const end = await create.run(fields.name.trim())
    if (end?.status === 'done') form.reset() // ready for the next one
  }

  return (
    <PopoverForm label="Add repo" onSubmit={() => void add()} result={<CreateRepoMessage state={create.state} />}>
      <TextField
        label="Repository name"
        name="repo-name"
        autoComplete="off"
        spellCheck={false}
        autoFocus
        {...form.field('name')}
        trailing={<SubmitButton busy={create.running} busyLabel="Adding...">Add</SubmitButton>}
      />
    </PopoverForm>
  )
}
