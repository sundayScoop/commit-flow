import type { ReactNode } from 'react'

/** One column: its heading, and what to show in it for each row. */
export type Column<Row> = {
  header: string
  cell: (row: Row) => ReactNode
}

/** The page a row opens, and what the row is called as a link, e.g. "Edit developer (a)". */
export type RowLink = { href: string; label: string }

type DataTableProps<Row> = {
  rows: readonly Row[]
  /** A stable, unique key per row, e.g. its id. */
  rowKey: (row: Row) => string
  columns: readonly Column<Row>[]
  /** Buttons for a row (e.g. Delete), in a last column of their own at the right end. */
  actions?: (row: Row) => ReactNode
  /**
   * Makes each row open a page: a click anywhere on it follows the link. The cells look as they would without it;
   * keyboard and screen reader users reach the row as a link named by `label`.
   */
  rowLink?: (row: Row) => RowLink
}

// A table of rows, one column per entry in `columns`. To add a column, add an entry; to add a row button, return
// it from `actions`; to make rows open a page, give `rowLink`.
export default function DataTable<Row>({ rows, rowKey, columns, actions, rowLink }: DataTableProps<Row>) {
  return (
    <table className="table">
      <thead>
        <tr>
          {columns.map(column => <th key={column.header} scope="col">{column.header}</th>)}
          {actions && <th scope="col" className="table-actions"><span className="visually-hidden">Actions</span></th>}
        </tr>
      </thead>
      <tbody>
        {rows.map(row => {
          const link = rowLink?.(row)
          return (
            <tr key={rowKey(row)} className={link ? 'row-link' : undefined}>
              {columns.map((column, i) => (
                <td key={column.header}>
                  {i === 0 && link && <RowLinkAnchor link={link} />}
                  {column.cell(row)}
                </td>
              ))}
              {actions && <td className="table-actions">{actions(row)}</td>}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

// The row's link: no visible text of its own, but stretched over the whole row (app.css, .row-link-target), so the
// row is what's clicked; the row shows its focus.
function RowLinkAnchor({ link }: { link: RowLink }) {
  return (
    <a className="row-link-target" href={link.href}>
      <span className="visually-hidden">{link.label}</span>
    </a>
  )
}
