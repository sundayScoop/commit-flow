import type { Approval } from './approval.ts'

// Putting change requests together on the Approvals page, so that requests made by one action (a role added to
// three repositories is three requests) read, and are approved or denied, as one. No React and no network in here.
//
// Each way of grouping is an ApprovalGrouping; the page uses every one listed in groupings.ts.

/**
 * A way of putting requests together. To add one: write it (as roleGroupings.ts does), then list it in
 * groupings.ts.
 */
export type ApprovalGrouping = {
  /** Unique among the groupings, e.g. 'role-additions'. */
  id: string
  /** Which of this grouping's groups the request is in, or null when it is in none of them. */
  groupOf(approval: Approval): string | null
  /** What the group's requests do together, e.g. "Add 2 repos to role developer". Given two or more. */
  title(members: readonly Approval[]): string
}

/** Requests the page shows as one entry. */
export type ApprovalGroup = {
  /** Unique on the page: the grouping's id, then the group's own key. */
  key: string
  title: string
  /** Two or more, in list order. */
  members: Approval[]
}

/** One entry of the page's list: a request on its own, or a group of them. */
export type ApprovalListItem =
  | { kind: 'single'; approval: Approval }
  | { kind: 'group'; group: ApprovalGroup }

/**
 * The list as the page shows it, in the same order. Requests a grouping puts together become one entry, where the
 * first of them was. A request goes to the first grouping (in the order given) that takes it. A group of one is
 * just that request: it is shown on its own.
 */
export function groupApprovals(approvals: readonly Approval[], groupings: readonly ApprovalGrouping[]): ApprovalListItem[] {
  // Which group each request is in, if any, and each group's requests, in list order.
  const placements = approvals.map(approval => placementOf(approval, groupings))
  const members = new Map<string, Approval[]>()
  approvals.forEach((approval, index) => {
    const placement = placements[index]
    if (placement) members.set(placement.groupKey, [...(members.get(placement.groupKey) ?? []), approval])
  })

  const items: ApprovalListItem[] = []
  const placed = new Set<string>()
  approvals.forEach((approval, index) => {
    const placement = placements[index]
    const group = placement ? members.get(placement.groupKey) ?? [] : []
    if (!placement || group.length < 2) {
      items.push({ kind: 'single', approval })
    } else if (!placed.has(placement.groupKey)) {
      placed.add(placement.groupKey)
      const { groupKey, grouping } = placement
      items.push({ kind: 'group', group: { key: groupKey, title: grouping.title(group), members: group } })
    }
  })
  return items
}

/** The group a request is in: its key on the page, and the grouping that put it there. */
type Placement = { groupKey: string; grouping: ApprovalGrouping }

// The group a request is in, by the first grouping that takes it; null for none.
function placementOf(approval: Approval, groupings: readonly ApprovalGrouping[]): Placement | null {
  for (const grouping of groupings) {
    const key = grouping.groupOf(approval)
    if (key !== null) return { groupKey: `${grouping.id}:${key}`, grouping }
  }
  return null
}
