import type { RoleScope } from '../roles/role.ts'

// What a trigger flow's diagram holds, independent of any screen or diagram library. No React and no network in here.
//
// A trigger flow says what has to happen before an action (signing a git commit or a release tag) is carried out. Its
// flow is a set of steps joined by links, which run from the request, through any approvals, to Execute:
//
//   Request ──┬──> Approval a ──┬──> Approval c ──> Execute        (a or b) and c
//             └──> Approval b ──┘
//
// The action is carried out once every approval on at least one path has been given. So approvals in sequence are all
// required, in any order, and approvals in parallel are alternatives. The same role twice on a path means two people.
//
// The request is made by someone holding a role connected to the trigger flow (triggerRoles in triggerFlow.ts); the step
// names that role itself when the flow was created for one. An approval is made by someone holding the step's role.
//
// checkLink says whether one new link is allowed, and findProblems checks a whole flow. To add a kind of step, see
// src/README.md.

export const STEP_KIND_IDS = ['request', 'approval', 'execute'] as const
export type StepKind = (typeof STEP_KIND_IDS)[number]

/** The kinds of step made by someone holding a role. */
export type RoleStepKind = 'request' | 'approval'

export const TRIGGER_FLOW_ACTION_IDS = ['sign-commit', 'sign-release-tag'] as const
export type TriggerFlowAction = (typeof TRIGGER_FLOW_ACTION_IDS)[number]

/** What a request with no role connected can be for: one action, or both. */
export const REQUEST_ACTION_IDS = ['both', ...TRIGGER_FLOW_ACTION_IDS] as const
export type RequestAction = (typeof REQUEST_ACTION_IDS)[number]

/** A request with no role connected yet. */
export type UnconnectedRequest = { kind: 'request'; action: RequestAction; role?: undefined; scope?: undefined }

/** One step, as the admin set it up. */
export type Step =
  | { kind: 'request'; role: string; scope: RoleScope; action: TriggerFlowAction }
  | UnconnectedRequest
  | { kind: 'approval'; role: string; scope: RoleScope }
  | { kind: 'execute' }

export type FlowStep = Step & {
  id: string
  /** Where the admin left it in the diagram; none if it hasn't been drawn yet. Means nothing to the trigger flow. */
  position?: { x: number; y: number }
}

/** A link from one step's output to another's input. */
export type FlowLink = { from: string; to: string }

export type Flow = { steps: readonly FlowStep[]; links: readonly FlowLink[] }

type StepKindInfo = {
  label: string
  /** The label for picking its role; only for steps made by someone holding one. */
  roleLabel?: string
  /** What should lead to it; only for steps with an input. */
  follows?: string
  /** What it should lead to; only for steps with an output. */
  leadsTo?: string
}

export const STEP_KINDS: Record<StepKind, StepKindInfo> = {
  request: { label: 'Request', roleLabel: 'Who can request?', leadsTo: 'an Approval or Execute step' },
  approval: {
    label: 'Approval',
    roleLabel: 'Which role needs to approve?',
    follows: 'the request or another approval',
    leadsTo: 'another Approval or the Execute step',
  },
  execute: { label: 'Execute', follows: 'the request or an approval' },
}

type ActionInfo = {
  /** The type of trigger flow it has, e.g. for a column of types. */
  type: string
  /** What is done, e.g. "Create Commit Signing Trigger Flow". */
  label: string
}

export const ACTIONS: Record<RequestAction, ActionInfo> = {
  both: { type: 'Git Commit and Release Tag', label: 'Commit and Release Tag Signing' },
  'sign-commit': { type: 'Git Commit', label: 'Commit Signing' },
  'sign-release-tag': { type: 'Release Tag', label: 'Release Tag Signing' },
}

/** What an action's trigger flows are called, e.g. "Git Commit Trigger Flow". */
export function triggerFlowKind(action: TriggerFlowAction): string {
  return `${ACTIONS[action].type} Trigger Flow`
}

export function needsRole(kind: StepKind): kind is RoleStepKind {
  return STEP_KINDS[kind].roleLabel !== undefined
}

export function hasInput(kind: StepKind): boolean {
  return STEP_KINDS[kind].follows !== undefined
}

export function hasOutput(kind: StepKind): boolean {
  return STEP_KINDS[kind].leadsTo !== undefined
}

/** The step in words, e.g. "Approval by qa", "Execute". */
export function stepName(step: Step): string {
  switch (step.kind) {
    case 'request':
    case 'approval':
      return step.role ? `${STEP_KINDS[step.kind].label} by ${step.role}` : STEP_KINDS[step.kind].label
    case 'execute':
      return STEP_KINDS[step.kind].label
  }
}

export type LinkCheck = { ok: true } | { ok: false; reason: string }

/** Whether `link` may be added to the flow, and if not, why not (in words for the admin). */
export function checkLink(flow: Flow, link: FlowLink): LinkCheck {
  const from = flow.steps.find(step => step.id === link.from)
  const to = flow.steps.find(step => step.id === link.to)
  if (!from || !to) return refuse('That step is no longer in the flow.')
  if (from.id === to.id) return refuse("A step can't connect to itself.")

  if (flow.links.some(each => each.from === from.id && each.to === to.id)) {
    return refuse('Those steps are connected already.')
  }
  if (leadsTo(flow, to.id, from.id)) {
    return refuse(`That would make a loop: ${stepName(to)} already leads to ${stepName(from)}.`)
  }
  if (leadsTo(flow, from.id, to.id)) {
    return refuse(`That would skip approvals: ${stepName(from)} already leads to ${stepName(to)} through other steps.`)
  }
  // The link can also complete a way around one that's already there.
  const linked = { ...flow, links: [...flow.links, link] }
  if (shortcutsIn(linked).length > shortcutsIn(flow).length) {
    return refuse('That would go around a connection that is already there. Disconnect that one first.')
  }
  return { ok: true }
}

/** A flow-wide problem, or one with a step (`stepId`). */
export type FlowProblem = { stepId?: string; message: string }

/** What stops the flow being a complete trigger flow, in words for the admin; empty when it's ready. */
export function findProblems(flow: Flow): FlowProblem[] {
  const problems: FlowProblem[] = []

  const requests = flow.steps.filter(step => step.kind === 'request').length
  if (requests === 0) problems.push({ message: 'Add a request: every flow starts with exactly one.' })
  if (requests > 1) problems.push({ message: `A flow has exactly one request, and this one has ${requests}.` })

  // A flow with none is caught below: its request leads nowhere.
  const executes = flow.steps.filter(step => step.kind === 'execute').length
  if (executes > 1) problems.push({ message: `A flow has exactly one Execute step, and this one has ${executes}.` })

  const shortcuts = shortcutsIn(flow)
  for (const step of flow.steps) {
    const { follows, leadsTo: next } = STEP_KINDS[step.kind]
    if (follows && !flow.links.some(link => link.to === step.id)) {
      problems.push({ stepId: step.id, message: `Nothing leads to ${stepName(step)}: connect ${follows} to it.` })
    }
    if (next && !flow.links.some(link => link.from === step.id)) {
      problems.push({ stepId: step.id, message: `${stepName(step)} leads nowhere: connect it to ${next}.` })
    }
    if (shortcuts.some(link => link.to === step.id)) {
      problems.push({ stepId: step.id, message: `A connection to ${stepName(step)} skips approvals: disconnect it.` })
    }
  }
  return problems
}

/** The fewest approvals that let the flow execute; 0 if it needs none. */
export function approvalsNeeded(flow: Flow): number {
  const seen = new Set<string>()
  let reached: readonly FlowStep[] = flow.steps.filter(step => step.kind === 'request')
  // Each round is one more step along every path. Execute is one step after the last approval.
  for (let approvals = -1; reached.length > 0; approvals++) {
    if (reached.some(step => step.kind === 'execute')) return approvals
    const from = new Set(reached.map(step => step.id))
    from.forEach(id => seen.add(id))
    const next = new Set(flow.links.filter(link => from.has(link.from)).map(link => link.to))
    reached = flow.steps.filter(step => next.has(step.id) && !seen.has(step.id))
  }
  return 0
}

/**
 * The flow's links once a new approval is put just before Execute: whatever led to Execute leads to it instead. If
 * nothing did, the steps that lead nowhere do.
 */
export function linksWithApproval(flow: Flow, approvalId: string): readonly FlowLink[] {
  const execute = flow.steps.find(step => step.kind === 'execute')
  if (!execute) return flow.links

  const intoExecute = flow.links.filter(link => link.to === execute.id)
  const before = intoExecute.length > 0
    ? intoExecute.map(link => link.from)
    : flow.steps
        .filter(step => hasOutput(step.kind) && !flow.links.some(link => link.from === step.id))
        .map(step => step.id)
  return [
    ...flow.links.filter(link => link.to !== execute.id),
    ...before.map(from => ({ from, to: approvalId })),
    { from: approvalId, to: execute.id },
  ]
}

function refuse(reason: string): LinkCheck {
  return { ok: false, reason }
}

/** The links that skip approvals: those whose two steps are also joined through others. */
function shortcutsIn(flow: Flow): FlowLink[] {
  return flow.links.filter(link => {
    const others = flow.links.filter(other => other !== link)
    return leadsTo({ ...flow, links: others }, link.from, link.to)
  })
}

/** Whether following links forward from `start` reaches `target`. */
function leadsTo(flow: Flow, start: string, target: string): boolean {
  const seen = new Set<string>()
  const pending = [start]
  for (let id = pending.pop(); id !== undefined; id = pending.pop()) {
    if (id === target) return true
    if (seen.has(id)) continue
    seen.add(id)
    for (const link of flow.links) if (link.from === id) pending.push(link.to)
  }
  return false
}
