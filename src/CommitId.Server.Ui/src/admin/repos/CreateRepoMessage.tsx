import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import type { ActionState } from '../../hooks/useAction.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import WriteOutcomeMessage from '../shared/WriteOutcomeMessage.tsx'

// How adding a repo went, for both ways of adding one: the Add Repo form, and the offer when a search finds none.
// `state` is createRepo's, run with the repo's name.
export default function CreateRepoMessage({ state }: { state: ActionState<string, WriteOutcome> }) {
  return (
    <WriteOutcomeMessage
      state={state}
      applied={name => <>Added {name}.</>}
      pending={name => <><strong>{name} is waiting for approval.</strong> It appears once approved on the Approvals page.</>}
      conflict={name => <>A repo named {name} already exists.</>}
      failedAction={name => `add ${name}`}
      forbidden={missingRoleMessage('add repos', 'manage-realm')}
    />
  )
}
