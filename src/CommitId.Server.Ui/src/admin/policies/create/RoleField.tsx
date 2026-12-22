import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import RadioListField from '../../../components/RadioListField.tsx'
import type { LoadState } from '../../../hooks/useLoad.ts'
import { isOnlyGlobal, type NamedRole } from '../../roles/role.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'

type RoleFieldProps = {
  label: string
  /** The roles to choose from. */
  roles: LoadState<NamedRole[]>
  value: string
  onChange: (role: string) => void
  autoFocus?: boolean
}

// Picks one role by name, with global-only roles listed apart.
export default function RoleField({ roles, ...field }: RoleFieldProps) {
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

  const groups = [
    { label: 'Repo roles', options: roles.data.filter(role => !isOnlyGlobal(role)).map(({ name }) => name) },
    { label: 'Global roles', options: roles.data.filter(isOnlyGlobal).map(({ name }) => name) },
  ]
  return <RadioListField groups={groups} filterPlaceholder="Filter roles" {...field} />
}
