import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { approveChangeRequest, denyChangeRequest, type ApprovalResult } from '../../api/tidecloak/changeRequests.ts'
import { useEnclaveSigner } from '../../api/tidecloak/useEnclaveSigner.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { listApprovals } from './approvalsApi.ts'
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

const IDLE: RowState = { status: 'idle' }

// State and behaviour of the Approvals page, kept out of the view so the view only lays it out.
export function useApprovals() {
  const admin = useTideCloakAdmin()
  const sign = useEnclaveSigner()
  const { isInitializing } = useTideCloak()
  const [list, setList] = useState<ApprovalListState>({ approvals: null, loading: false, error: null })
  const [rows, setRows] = useState<ReadonlyMap<string, RowState>>(new Map())
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const inFlight = useRef<AbortController | null>(null)
  // A ref, not `rows`: a second click can arrive before the re-render that disables the buttons.
  const busy = useRef(new Set<string>())

  useEffect(() => () => inFlight.current?.abort(), []) // nothing lands after the page closes

  // Loads as soon as TideCloak has started (signed out, that shows the sign-in prompt).
  const loadOnStart = useEffectEvent(() => reload())
  useEffect(() => {
    if (!isInitializing) loadOnStart()
  }, [isInitializing])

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

  return {
    list,
    outcome,
    rowState: (approval: Approval): RowState => rows.get(approval.changeRequest.id) ?? IDLE,
    reload,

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
  }
}
