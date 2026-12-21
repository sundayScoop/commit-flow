import type { WriteOutcome } from '../../api/tidecloak/changeRequests.ts'
import DataTable, { type Column } from '../../components/DataTable.tsx'
import { PopoverButton } from '../../components/Popover.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { href } from '../../routing/href.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminAction } from '../shared/useAdminAction.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import AddRepoForm from './AddRepoForm.tsx'
import CreateRepoMessage from './CreateRepoMessage.tsx'
import { validateRepoName } from './repo.ts'
import { createRepo, searchReposWithSummaries, type RepoWithSummary } from './reposApi.ts'
import { policiesText, rolesText } from './repoSummary.ts'

const REPO_COLUMNS: readonly Column<RepoWithSummary>[] = [
  { header: 'Repository', cell: repo => repo.name },
  { header: 'Roles', cell: repo => rolesText(repo.summary.roles) },
  { header: 'Policies', cell: repo => policiesText(repo.summary.policies) },
]

// The page at /admin-dashboard/repos, from the side menu: the repositories, searchable and paged, and adding
// new ones. Each one shows its roles and policies, and links to its Manage Access page.
export default function GitReposPage() {
  const repos = useAdminSearch(searchReposWithSummaries)

  // A pending change isn't in the list yet, so only an applied one is worth reloading for.
  function reloadIfApplied(outcome: WriteOutcome) {
    if (outcome === 'applied') repos.reload()
  }

  return (
    <main className="page">
      <h1>Git Repos</h1>

      <div className="toolbar">
        <SearchBar label="Search repos" placeholder="Start of a repo name" onSearch={repos.search} busy={repos.loading} />
        <PopoverButton label="Add Repo">
          <AddRepoForm onAdded={reloadIfApplied} />
        </PopoverButton>
      </div>

      <SearchResults
        search={repos}
        // Keyed by the search, so a new search starts the offer to add afresh.
        empty={query => <NoReposMessage key={query} query={query} onAdded={reloadIfApplied} />}
        action="list repos"
        forbidden={missingRoleMessage('list repos', 'view-realm')}
      >
        {items => (
          <DataTable
            rows={items}
            rowKey={repo => repo.realmRoleName}
            columns={REPO_COLUMNS}
            actions={repo => (
              // A link styled as a button: it opens another page.
              <a
                className="btn btn-secondary btn-small"
                href={href('/admin-dashboard/manage-access/:repoName', { repoName: repo.name })}
                aria-label={`Manage access to ${repo.name}`}
              >
                Manage access
              </a>
            )}
          />
        )}
      </SearchResults>
    </main>
  )
}

// Shown when a search finds nothing. If the search is a valid repo name, offers to add a repo by that name.
function NoReposMessage({ query, onAdded }: { query: string; onAdded: (outcome: WriteOutcome) => void }) {
  const create = useAdminAction(createRepo, { onDone: onAdded })
  const name = query.trim()
  if (!name) return <p className="message">There are no repos yet. Add one to get started.</p>

  // Once added (or waiting for approval), that replaces the "not found" message.
  if (create.state.status === 'done') return <CreateRepoMessage state={create.state} />

  const canOffer = validateRepoName(name) === null
  return (
    <>
      <p className="message">
        No repos start with "{name}".
        {canOffer && (
          <>
            {' '}<strong>Would you like to add {name}?</strong>
            <button
              className="btn btn-secondary btn-small message-action"
              type="button"
              aria-label={`Add ${name}`}
              disabled={create.running}
              onClick={() => void create.run(name)}
            >
              {create.running ? 'Adding...' : 'Add'}
            </button>
          </>
        )}
      </p>
      <CreateRepoMessage state={create.state} />
    </>
  )
}
