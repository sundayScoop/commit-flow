import { useState } from 'react'
import type { WriteOutcome } from '../../../api/tidecloak/changeRequests.ts'
import { displayName, type TideCloakUser } from '../../../api/tidecloak/users.ts'
import DataTable, { type Column } from '../../../components/DataTable.tsx'
import { PopoverPanel } from '../../../components/Popover.tsx'
import SearchBar from '../../../components/SearchBar.tsx'
import SearchResults from '../../../components/SearchResults.tsx'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'
import { useAdminAction } from '../../shared/useAdminAction.ts'
import { useAdminSearch } from '../../shared/useAdminSearch.ts'
import WriteOutcomeMessage from '../../shared/WriteOutcomeMessage.tsx'
import { grantRepoAccess, searchUsersToAdd, type UserToAdd } from './repoUsersApi.ts'

type AddRepoUserFormProps = {
  repoName: string
  onAdded: (outcome: WriteOutcome) => void
}

const CANDIDATE_COLUMNS: readonly Column<UserToAdd>[] = [
  { header: 'User', cell: ({ user }) => userLabel(user) },
]

// The Add User popover: find a user and give them access to the repo. Stays open, so several can be added in a row.
export default function AddRepoUserForm({ repoName, onAdded }: AddRepoUserFormProps) {
  const candidates = useAdminSearch((admin, query, page) => searchUsersToAdd(admin, repoName, query, page), { pageSize: 5 })
  // Users added while the popover is open, so their row says so instead of offering Add again.
  const [added, setAdded] = useState<ReadonlyMap<string, WriteOutcome>>(new Map())
  const grant = useAdminAction((admin, user: TideCloakUser) => grantRepoAccess(admin, repoName, user.id), {
    onDone(outcome, user) {
      setAdded(previous => new Map(previous).set(user.id, outcome))
      onAdded(outcome)
    },
  })

  // An Add button, or why there isn't one: the user already has access, or was just added.
  function action({ user, hasAccess }: UserToAdd) {
    const outcome = added.get(user.id)
    if (hasAccess || outcome === 'applied') return <>Has access</>
    if (outcome === 'pending-approval') return <>Awaiting approval</>

    const addingThis = grant.state.status === 'running' && grant.state.input.id === user.id
    return (
      <button
        className="btn btn-secondary btn-small"
        type="button"
        aria-label={`Add ${displayName(user)}`}
        disabled={grant.running}
        onClick={() => void grant.run(user)}
      >
        {addingThis ? 'Adding...' : 'Add'}
      </button>
    )
  }

  return (
    <PopoverPanel
      label="Add user"
      result={
        <WriteOutcomeMessage
          state={grant.state}
          applied={user => <>{displayName(user)} now has access to {repoName}.</>}
          pending={user => <><strong>{displayName(user)} is awaiting approval for access to {repoName}.</strong> Approve it on the Approvals page.</>}
          failedAction={user => `give ${displayName(user)} access`}
          forbidden={missingRoleMessage('give users access', 'manage-users')}
        />
      }
    >
      <SearchBar
        label="Find a user"
        placeholder="Name, username or email"
        onSearch={candidates.search}
        busy={candidates.loading}
        autoFocus
      />

      <SearchResults
        search={candidates}
        empty={query => (query ? `No users match "${query}".` : 'There are no users yet.')}
        action="search users"
        forbidden={missingRoleMessage('view users', 'view-users')}
      >
        {items => <DataTable rows={items} rowKey={({ user }) => user.id} columns={CANDIDATE_COLUMNS} actions={action} />}
      </SearchResults>
    </PopoverPanel>
  )
}

// "Alice Smith (alice)", or just the username when the user has no name set.
function userLabel(user: TideCloakUser): string {
  const name = displayName(user)
  return name === user.username ? name : `${name} (${user.username})`
}
