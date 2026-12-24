import type { ReactNode } from 'react'
import DataTable from '../../components/DataTable.tsx'
import LineIcon from '../../components/LineIcon.tsx'
import SearchBar from '../../components/SearchBar.tsx'
import SearchResults from '../../components/SearchResults.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useAdminSearch } from '../shared/useAdminSearch.ts'
import type { Role } from './role.ts'
import { ROLE_COLUMNS } from './roleColumns.ts'
import { addRoleHref } from './roleHrefs.ts'
import { searchRoles } from './rolesApi.ts'

// Few enough that a modal fits on the screen without scrolling.
const ROLE_PAGE_SIZE = 8

type RoleSearchProps = {
  /** A role's button, e.g. Assign, or its status. */
  action: (role: Role) => ReactNode
  /** Open Create Role in a new tab, when leaving the page would lose the admin's work. */
  createInNewTab?: boolean
}

// Finds roles in a modal, one row per place a role applies, each with a button.
export default function RoleSearch({ action, createInNewTab = false }: RoleSearchProps) {
  const roles = useAdminSearch(searchRoles, { pageSize: ROLE_PAGE_SIZE })

  return (
    <>
      <div className="toolbar">
        {/* The modal's title says what the search is for, so its label is for screen readers only. */}
        <SearchBar
          label="Find a role"
          hideLabel
          placeholder="Role or repo name"
          onSearch={roles.search}
          busy={roles.loading}
          autoFocus
        />
        <a className="btn btn-tinted" href={addRoleHref()} target={createInNewTab ? '_blank' : undefined}>
          <LineIcon name="plus" />
          Create Role
        </a>
      </div>
      <SearchResults
        search={roles}
        empty={query => (query ? `No roles or repos start with "${query}".` : 'There are no roles yet.')}
        action="list roles"
        forbidden={missingRoleMessage('list roles', 'view-realm')}
      >
        {items => <DataTable rows={items} rowKey={role => role.realmRoleName} columns={ROLE_COLUMNS} actions={action} />}
      </SearchResults>
    </>
  )
}
