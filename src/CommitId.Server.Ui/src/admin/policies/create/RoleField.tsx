import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import SearchPickField from '../../../components/SearchPickField.tsx'
import type { LoadState } from '../../../hooks/useLoad.ts'
import { scopeLabel, type NamedRole } from '../../roles/role.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'

const ROLES = { one: 'role', many: 'roles' }

type RoleFieldProps = {
  label: string
  /** The roles to choose from. */
  roles: LoadState<NamedRole[]>
  value: string
  onChange: (role: string) => void
  autoFocus?: boolean
}

// Picks a role by name from a searchable list, each with where it applies, or says why the roles can't be listed.
export default function RoleField({ roles, ...field }: RoleFieldProps) {
  if (roles.status === 'failed') {
    return <ApiErrorMessage error={roles.error} action="list roles" forbidden={missingRoleMessage('list roles', 'view-realm')} />
  }
  const options = roles.status === 'loaded'
    ? roles.data.map(({ name, scopes }) => ({ name, note: scopes.map(scopeLabel).join(' · ') }))
    : []
  return <SearchPickField itemName={ROLES} options={options} loading={roles.status === 'loading'} {...field} />
}
