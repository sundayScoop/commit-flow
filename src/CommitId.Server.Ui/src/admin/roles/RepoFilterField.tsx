import { useTideCloak } from '@tidecloak/react'
import { useHttpClient } from '../../api/useHttpClient.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import SelectField from '../../components/SelectField.tsx'
import { useLoad } from '../../hooks/useLoad.ts'
import { listRepos } from '../repos/reposApi.ts'

type RepoFilterFieldProps = {
  /** The repo picked, or null for any. */
  value: string | null
  onChange: (repoName: string | null) => void
}

// Narrows a list to one repo, or any.
export default function RepoFilterField({ value, onChange }: RepoFilterFieldProps) {
  const server = useHttpClient('')
  const { isInitializing } = useTideCloak()
  const repos = useLoad(signal => listRepos(server, signal), { loadInitially: !isInitializing })
  const names = repos.state.status === 'loaded' ? repos.state.data.map(repo => repo.name) : []
  const options = [ANY_REPO, ...names.map(name => ({ value: name, label: name }))]

  return (
    <div className="repo-filter">
      <SelectField label="Repo" value={value ?? ANY_REPO.value} options={options} onChange={name => onChange(name || null)} />
      {repos.state.status === 'failed' && (
        <ApiErrorMessage error={repos.state.error} action="list repos" forbidden="Your account can't list repos." />
      )}
    </div>
  )
}

// No repo's name is empty (validateRepoName), so '' can't be taken for one.
const ANY_REPO = { value: '', label: 'Any repo' }
