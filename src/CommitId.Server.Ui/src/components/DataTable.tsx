import type { ReactNode } from 'react'

/** One column: its heading, and what to show in it for each row. */
export type Column<Row> = {
  header: string
  cell: (row: Row) => ReactNode
}

type DataTableProps<Row> = {
  rows: readonly Row[]
  /** A stable, unique key per row, e.g. its id. */
  rowKey: (row: Row) => string
  columns: readonly Column<Row>[]
  /** Buttons for a row (e.g. Delete), in a last column of their own at the right end. */
  actions?: (row: Row) => ReactNode
}

// A table of rows, one column per entry in `columns`. To add a column, add an entry; to add a row button, return
// it from `actions`.
export default function DataTable<Row>({ rows, rowKey, columns, actions }: DataTableProps<Row>) {
  return (
    <table className="table">
      <thead>
        <tr>
          {columns.map(column => <th key={column.header} scope="col">{column.header}</th>)}
          {actions && <th scope="col" className="table-actions"><span className="visually-hidden">Actions</span></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => (
          <tr key={rowKey(row)}>
            {columns.map(column => <td key={column.header}>{column.cell(row)}</td>)}
            {actions && <td className="table-actions">{actions(row)}</td>}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
