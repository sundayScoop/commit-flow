import type { Column, RowLink } from '../../components/DataTable.tsx'
import { ACTIONS } from './flow.ts'
import { requestActionOf, type TriggerFlow } from './triggerFlow.ts'
import { editTriggerFlowHref } from './triggerFlowHrefs.ts'

// What the tables of trigger flows share: the Trigger Flows page's, and a repo's Trigger Flows tab's.

export const NAME_COLUMN: Column<TriggerFlow> = { header: 'Name', cell: ({ name }) => name }

export const TYPE_COLUMN: Column<TriggerFlow> = {
  header: 'Type',
  cell: ({ flow }) => {
    const action = requestActionOf(flow)
    return action && ACTIONS[action].type
  },
}

export const STATUS_COLUMN: Column<TriggerFlow> = {
  header: 'Status',
  cell: ({ pending }) => (pending ? <span className="badge">Pending</span> : 'Ready'),
}

/** Opens a row's trigger flow. */
export function triggerFlowLink(triggerFlow: TriggerFlow): RowLink {
  return { href: editTriggerFlowHref(triggerFlow), label: `${triggerFlow.pending ? 'View' : 'Edit'} ${triggerFlow.name}` }
}
