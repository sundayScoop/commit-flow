import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import RadioListField from '../../../components/RadioListField.tsx'
import type { LoadState } from '../../../hooks/useLoad.ts'
import { distinctScopes, roleLabel, type Role } from '../../roles/role.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'

type RoleFieldProps = {
  label: string
  /** The roles to choose from. */
  roles: LoadState<Role[]>
  value: Role | null
  onChange: (role: Role | null) => void
  autoFocus?: boolean
}

// Picks one role, with the global ones listed apart. Roles from several repos are shown with their repo's name.
export default function RoleField({ roles, value, onChange, ...field }: RoleFieldProps) {
  if (roles.status === 'loading') return <p className="message">Loading roles...</p>
  if (roles.status === 'failed') {
    return (
      <ApiErrorMessage
        error={roles.error}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      />
    )
  }
  if (roles.data.length === 0) return <p className="message">There are no roles to choose from.</p>

  const repoRoles = roles.data.filter(({ scope }) => scope.kind === 'repo')
  const globalRoles = roles.data.filter(({ scope }) => scope.kind === 'global')
  const inOneRepo = distinctScopes(repoRoles.map(({ scope }) => scope)).length <= 1
  const groups = [
    { label: 'Repo roles', options: repoRoles.map(role => optionFor(role, inOneRepo ? role.name : roleLabel(role))) },
    { label: 'Global roles', options: globalRoles.map(role => optionFor(role, role.name)) },
  ]
  return (
    <RadioListField
      groups={groups}
      filterPlaceholder="Filter roles"
      value={value?.realmRoleName ?? ''}
      onChange={picked => onChange(roles.data.find(role => role.realmRoleName === picked) ?? null)}
      {...field}
    />
  )
}

function optionFor({ realmRoleName }: Role, label: string) {
  return { value: realmRoleName, label }
}
