import type { Column } from '../../components/DataTable.tsx'
import { scopeLabel, type Role, type RoleGroup } from './role.ts'

/** The columns of a table of realm roles, one row each: the role's name, and where it applies. */
export const ROLE_COLUMNS: readonly Column<Role>[] = [
  { header: 'Role', cell: role => role.name },
  { header: 'Applies to', cell: role => scopeLabel(role.scope) },
]

/** The columns of a table of roles, one row per role (RoleGroup): its name, and every place it applies, e.g. "c · d". */
export const ROLE_GROUP_COLUMNS: readonly Column<RoleGroup>[] = [
  { header: 'Role', cell: group => group.name },
  { header: 'Applies to', cell: group => group.scopes.map(scopeLabel).join(' · ') },
]
