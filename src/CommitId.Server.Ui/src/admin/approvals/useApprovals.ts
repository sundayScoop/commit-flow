import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'
import {
  approveChangeRequest,
  approveChangeRequests,
  denyChangeRequest,
  type ApprovalResult,
} from '../../api/tidecloak/changeRequests.ts'
import { useEnclaveSigner } from '../../api/tidecloak/useEnclaveSigner.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { listApprovals } from './approvalsApi.ts'
import { groupApprovals, type ApprovalGroup } from './groupApprovals.ts'
import { APPROVAL_GROUPINGS } from './groupings.ts'
import { pendingCount } from './pendingCount.ts'
import type { Approval } from './approval.ts'

export type ApprovalListState = {
  /** The last list loaded; null until the first load succeeds. Kept up while a reload runs. */
  approvals: Approval[] | null
  loading: boolean
  error: unknown
}

/** One request's row: the buttons it shows, and how its last action went. */
export type RowState =
  | { status: 'idle' }
  | { status: 'confirming-deny' }
  | { status: 'approving' }
  | { status: 'denying' }
  | { status: 'failed'; action: 'approve' | 'deny'; error: unknown }

/** What the admin's last approve or deny did, for the message above the list. */
export type Outcome =
  | { kind: 'approved'; approval: Approval; result: ApprovalResult }
  | { kind: 'denied'; approval: Approval }
  /**
   * From approving several at once (ticked rows, or a group, which `title` names): what each approval did, and how
   * many weren't approved (each row shows why).
   */
  | { kind: 'approved-several'; title?: string; approved: { approval: Approval; result: ApprovalResult }[]; failed: number }
  /** From denying a group: how many were denied, and how many weren't (each row shows why). */
  | { kind: 'denied-several'; title: string; denied: number; failed: number }

const IDLE: RowState = { status: 'idle' }
const APPROVING: RowState = { status: 'approving' }
const DENYING: RowState = { status: 'denying' }

// State and behaviour of the Approvals page, kept out of the view so the view only lays it out.
export function useApprovals() {
  const admin = useTideCloakAdmin()
  const sign = useEnclaveSigner()
  const { isInitializing } = useTideCloak()
  const [list, setList] = useState<ApprovalListState>({ approvals: null, loading: false, error: null })
  const [rows, setRows] = useState<ReadonlyMap<string, RowState>>(new Map())
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  // Ticked rows, by change request id. Ones that leave the list on a reload are dropped.
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [approvingSelected, setApprovingSelected] = useState(false)
  const inFlight = useRef<AbortController | null>(null)
  // A ref, not `rows`: a second click can arrive before the re-render that disables the buttons.
  const busy = useRef(new Set<string>())

  useEffect(() => () => inFlight.current?.abort(), []) // nothing lands after the page closes

  // Loads as soon as TideCloak has started (signed out, that shows the sign-in prompt).
  const loadOnStart = useEffectEvent(() => reload())
  useEffect(() => {
    if (!isInitializing) loadOnStart()
  }, [isInitializing])

  const listed = useMemo(() => list.approvals ?? [], [list.approvals])
  const items = useMemo(() => groupApprovals(listed, APPROVAL_GROUPINGS), [listed])
  const selection = listed.filter(approval => selected.has(approval.changeRequest.id))

  /** Loads the list again. Done after every approve and deny, as each changes counts and statuses. */
  function reload() {
    inFlight.current?.abort()
    const controller = new AbortController()
    inFlight.current = controller

    setList(previous => ({ ...previous, loading: true, error: null }))
    listApprovals(admin, controller.signal).then(
      approvals => {
        if (controller.signal.aborted) return
        setList({ approvals, loading: false, error: null })
        setSelected(previous => keepListed(previous, approvals))
        pendingCount.set(approvals.length) // the menu's badge follows at once, e.g. right after an approve
      },
      (error: unknown) => {
        if (!controller.signal.aborted) setList(previous => ({ ...previous, loading: false, error }))
      },
    )
  }

  function setRow(id: string, state: RowState) {
    setRows(previous => new Map(previous).set(id, state))
  }

  // Runs one action on one request: marks its row busy, then shows how it went and reloads the list.
  async function act(approval: Approval, action: 'approve' | 'deny', run: () => Promise<Outcome>) {
    const { id } = approval.changeRequest
    if (busy.current.has(id)) return
    busy.current.add(id)
    setRow(id, { status: action === 'approve' ? 'approving' : 'denying' })
    setOutcome(null)
    try {
      setOutcome(await run())
      setRow(id, IDLE)
    } catch (error) {
      setRow(id, { status: 'failed', action, error })
    } finally {
      busy.current.delete(id)
    }
    reload()
  }

  // The start of an action on several requests at once: those not busy already, marked busy with `state`.
  function begin(candidates: readonly Approval[], state: RowState): Approval[] {
    const chosen = candidates.filter(approval => !busy.current.has(approval.changeRequest.id))
    for (const id of idsOf(chosen)) busy.current.add(id)
    setRows(previous => withState(previous, idsOf(chosen), state))
    setOutcome(null)
    return chosen
  }

  // The end of one: each row shows how it went. The ones that went through are unticked; the ones that didn't keep
  // their error and stay ticked, to try again.
  function finish(chosen: readonly Approval[], action: 'approve' | 'deny', errors: ReadonlyMap<string, unknown>) {
    setRows(previous => {
      const next = new Map(previous)
      for (const id of idsOf(chosen)) next.set(id, errors.has(id) ? { status: 'failed', action, error: errors.get(id) } : IDLE)
      return next
    })
    setSelected(previous => without(previous, idsOf(chosen).filter(id => !errors.has(id))))
    for (const id of idsOf(chosen)) busy.current.delete(id)
  }

  // Approves several requests together: one Tide window signs all that need it. `title` names a group.
  async function approveMany(candidates: readonly Approval[], title?: string) {
    const chosen = begin(candidates, APPROVING)
    if (chosen.length === 0) return
    const errors = new Map<string, unknown>()
    try {
      const approved: { approval: Approval; result: ApprovalResult }[] = []
      for (const attempt of await approveChangeRequests(admin, idsOf(chosen), sign)) {
        const approval = chosen.find(a => a.changeRequest.id === attempt.changeRequestId)
        if ('error' in attempt) errors.set(attempt.changeRequestId, attempt.error)
        else if (approval) approved.push({ approval, result: attempt.result })
      }
      // Just one ticked and approved: the same message as its row's own Approve button.
      setOutcome(!title && chosen.length === 1 && approved.length === 1
        ? { kind: 'approved', ...approved[0] }
        : { kind: 'approved-several', title, approved, failed: errors.size })
    } finally {
      finish(chosen, 'approve', errors)
    }
    reload()
  }

  // Denies several requests, one after another, each only if it is still pending. `title` names their group.
  async function denyMany(candidates: readonly Approval[], title: string) {
    const chosen = begin(candidates, DENYING)
    if (chosen.length === 0) return
    const errors = new Map<string, unknown>()
    try {
      for (const id of idsOf(chosen)) {
        try {
          await denyChangeRequest(admin, id)
        } catch (error) {
          errors.set(id, error)
        }
      }
      setOutcome({ kind: 'denied-several', title, denied: chosen.length - errors.size, failed: errors.size })
    } finally {
      finish(chosen, 'deny', errors)
    }
    reload()
  }

  return {
    list,
    /** The list as the page shows it: requests on their own, and groups of them (see groupApprovals.ts). */
    items,
    outcome,
    rowState: (approval: Approval): RowState => rows.get(approval.changeRequest.id) ?? IDLE,
    reload,

    /** The ticked rows, in list order. */
    selection,
    isSelected: (approval: Approval) => selected.has(approval.changeRequest.id),
    toggleSelected: (approval: Approval) => setSelected(previous => toggled(previous, approval.changeRequest.id)),
    /** Ticks, or unticks, all of these: e.g. a group's requests. */
    selectMany: (approvals: readonly Approval[], ticked: boolean) =>
      setSelected(previous => (ticked ? withIds(previous, idsOf(approvals)) : without(previous, idsOf(approvals)))),
    selectAll: () => setSelected(new Set(idsOf(listed))),
    clearSelection: () => setSelected(new Set()),
    /** "Approve selected" is running. */
    approvingSelected,
    /** Approves the ticked rows together, like approveGroup. */
    approveSelected: async () => {
      setApprovingSelected(true)
      try {
        await approveMany(selection)
      } finally {
        setApprovingSelected(false)
      }
    },

    /** Approves as the signed-in admin; with several admins, Tide's window opens for them to sign. */
    approve: (approval: Approval) => act(approval, 'approve', async () => ({
      kind: 'approved',
      approval,
      result: await approveChangeRequest(admin, approval.changeRequest.id, sign),
    })),

    /** First step of denying: the row asks the admin to confirm. */
    askToDeny: (approval: Approval) => setRow(approval.changeRequest.id, { status: 'confirming-deny' }),
    cancelDeny: (approval: Approval) => setRow(approval.changeRequest.id, IDLE),
    deny: (approval: Approval) => act(approval, 'deny', async () => {
      await denyChangeRequest(admin, approval.changeRequest.id)
      return { kind: 'denied', approval }
    }),

    /** Approves every request in the group: one Tide window signs all that need it. */
    approveGroup: (group: ApprovalGroup) => approveMany(group.members, group.title),
    /** Denies every request in the group that is still pending. The view asks the admin to confirm first. */
    denyGroup: (group: ApprovalGroup) => denyMany(group.members, group.title),
  }
}

// Small helpers for the id sets and row states above: each returns a new value, for React state.

function idsOf(approvals: readonly Approval[]): string[] {
  return approvals.map(approval => approval.changeRequest.id)
}

function keepListed(ids: ReadonlySet<string>, approvals: Approval[]): ReadonlySet<string> {
  const listed = new Set(idsOf(approvals))
  return new Set([...ids].filter(id => listed.has(id)))
}

function toggled(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids)
  if (!next.delete(id)) next.add(id)
  return next
}

function withIds(ids: ReadonlySet<string>, add: string[]): ReadonlySet<string> {
  return new Set([...ids, ...add])
}

function without(ids: ReadonlySet<string>, remove: string[]): ReadonlySet<string> {
  const next = new Set(ids)
  for (const id of remove) next.delete(id)
  return next
}

function withState(rows: ReadonlyMap<string, RowState>, ids: string[], state: RowState): ReadonlyMap<string, RowState> {
  const next = new Map(rows)
  for (const id of ids) next.set(id, state)
  return next
}
