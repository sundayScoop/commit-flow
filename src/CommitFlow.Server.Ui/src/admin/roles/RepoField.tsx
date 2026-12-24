import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import MultiSelectField from '../../components/MultiSelectField.tsx'
import { searchRepos } from '../repos/reposApi.ts'
import { useServerSearch } from '../shared/useServerSearch.ts'

// Most repos the picker offers.
const REPO_LIMIT = 200

const REPOSITORIES = { one: 'repository', many: 'repositories' }

type RepoFieldProps = {
  value: readonly string[]
  onChange: (repos: readonly string[]) => void
  error: string | null
}

// Picks the repos a role is in.
export default function RepoField({ value, onChange, error }: RepoFieldProps) {
  const repos = useServerSearch(searchRepos, { pageSize: REPO_LIMIT })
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
