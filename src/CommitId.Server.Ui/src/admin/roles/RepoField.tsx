import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import MultiSelectField from '../../components/MultiSelectField.tsx'
import { usePagedSearch } from '../../hooks/usePagedSearch.ts'
import { searchRepos } from '../repos/reposApi.ts'

// Most repos the picker offers.
const REPO_LIMIT = 200

const REPOSITORIES = { one: 'repository', many: 'repositories' }

type RepoFieldProps = {
  value: readonly string[]
  onChange: (repos: readonly string[]) => void
  error: string | null
}

// The Repositories field of the Add Role and Edit Role pages: the repos a role is in, picked from the list. If the
// repos can't be listed it says why; the ones picked already stay, and can still be taken out.
export default function RepoField({ value, onChange, error }: RepoFieldProps) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  const repos = usePagedSearch((query, page) => searchRepos(server, query, page), {
    pageSize: REPO_LIMIT,
    loadInitially: !isInitializing,
  })
  const repoNames = repos.shown?.page.items.map(repo => repo.name) ?? []

  return (
    <>
      <MultiSelectField
        label="Repositories"
        itemName={REPOSITORIES}
        options={repoNames}
        value={value}
        onChange={onChange}
        loading={repos.loading}
        error={error}
      />
      {repos.state.status === 'failed' && (
        <ApiErrorMessage error={repos.state.error} action="list repos" forbidden="Your account can't list repos." />
      )}
    </>
  )
}
