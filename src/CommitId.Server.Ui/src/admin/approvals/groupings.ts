import type { ApprovalGrouping } from './groupApprovals.ts'
import { roleAdditions, roleRemovals } from './roleGroupings.ts'

/**
 * Every way the Approvals page puts change requests together (see groupApprovals.ts), tried in this order: a
 * request goes to the first that takes it. Add new groupings here.
 */
export const APPROVAL_GROUPINGS: readonly ApprovalGrouping[] = [roleAdditions, roleRemovals]
