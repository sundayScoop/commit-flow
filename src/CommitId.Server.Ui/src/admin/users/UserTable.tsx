import type { ReactNode } from 'react'
import { displayName, type TideCloakUser } from '../../api/tidecloak/users.ts'
import DataTable, { type Column } from '../../components/DataTable.tsx'

/** A column a screen adds after the standard ones, e.g. the Users page's "Tide". */
export type UserColumn = Column<TideCloakUser>

/** The columns every table of users has. */
const USER_COLUMNS: readonly UserColumn[] = [
  { header: 'Name', cell: user => displayName(user) },
  { header: 'Username', cell: user => user.username },
  { header: 'Email', cell: user => user.email ?? '-' },
  { header: 'Status', cell: user => (user.enabled ? 'Enabled' : 'Disabled') },
]

type UserTableProps = {
  users: TideCloakUser[]
  /** Columns after Status, in order. */
  extraColumns?: readonly UserColumn[]
  /** Buttons for a row (e.g. Delete), in a last column of their own at the right end. */
  actions?: (user: TideCloakUser) => ReactNode
}

// A page of users: name, username, email and status, plus any columns and row buttons the screen adds (the Users
// page adds its own). Any other screen listing users can use it as it is.
export default function UserTable({ users, extraColumns = [], actions }: UserTableProps) {
  return <DataTable rows={users} rowKey={user => user.id} columns={[...USER_COLUMNS, ...extraColumns]} actions={actions} />
}
