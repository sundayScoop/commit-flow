import type { ApprovalGrouping } from './groupApprovals.ts'
import { roleAdditions, roleRemovals } from './roleGroupings.ts'

/** Every way requests are grouped, tried in order. Add new ones here. */
export const APPROVAL_GROUPINGS: readonly ApprovalGrouping[] = [roleAdditions, roleRemovals]
