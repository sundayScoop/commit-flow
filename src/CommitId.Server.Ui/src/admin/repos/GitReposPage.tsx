import { useHttpClient } from '../../api/useHttpClient.ts'
import DataTable, { type Column, type RowLink } from '../../components/DataTable.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { manageAccessHref } from '../manage-access/manageAccessHref.ts'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import { validateRepoName } from './repo.ts'
import { addRepoHref } from './repoHrefs.ts'
import { searchReposWithRoles, type RepoWithRoles } from './reposApi.ts'

const REPO_COLUMNS: readonly Column<RepoWithRoles>[] = [
  { header: 'Repository', cell: repo => repo.name },
  { header: 'URL', cell: repo => <RepoUrl url={repo.url} /> },
  { header: 'Roles', cell: repo => repo.roles.join(' · ') || 'None' },
]

// The page at /admin-dashboard/repos, from the side menu: the repositories, searchable and paged, and a link
// to add one (AddRepoPage). Each one shows its URL and roles, and its row opens its Manage Access page.
export default function GitReposPage() {
  const server = useHttpClient('')
  const repos = useAdminSearch<RepoWithRoles>((admin, query, page) => searchReposWithRoles(server, admin, query, page))

  return (
    <main className="page">
      <h1>Git Repos</h1>

      <div className="toolbar">
        <SearchBar label="Search repos" placeholder="Start of a repo name" onSearch={repos.search} busy={repos.loading} />
        <a className="btn btn-secondary" href={addRepoHref()}>Add Repo</a>
      </div>

      <SearchResults
        search={repos}
        empty={query => <NoReposMessage query={query} />}
        action="list repos"
        forbidden={missingRoleMessage('list repos', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={repo => String(repo.id)} columns={REPO_COLUMNS} rowLink={manageAccessLink} />}
      </SearchResults>
    </main>
  )
}

function manageAccessLink({ name }: RepoWithRoles): RowLink {
  return { href: manageAccessHref(name), label: `Manage access to ${name}` }
}

// Opens the repo in a new tab. Only a web address is a link: a browser can't open an SSH one (git@github.com:...).
function RepoUrl({ url }: { url: string }) {
  if (!/^https?:\/\//i.test(url)) return url
  return <a href={url} target="_blank" rel="noreferrer">{url}</a>
}

// Shown when a search finds nothing. If the search is a valid repo name, offers to add a repo by that name.
function NoReposMessage({ query }: { query: string }) {
  if (!query) return <p className="message">There are no repos yet. Add one to get started.</p>

  return (
    <p className="message">
      No repos start with "{query}".
      {validateRepoName(query) === null && (
        <>
          {' '}<strong>Would you like to add {query}?</strong>
          <a className="btn btn-secondary btn-small message-action" href={addRepoHref(query)} aria-label={`Add ${query}`}>
            Add
          </a>
        </>
      )}
    </p>
  )
}
