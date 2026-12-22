import type { RoleScope } from '../roles/role.ts'

// What a policy's flow is, independent of any screen or diagram library. No React and no network in here.
//
// A policy says what has to happen before an action (signing a git commit or a release tag) is carried out. Its
// flow is a set of steps joined by links, each link from one step's output to an input of the next:
//
//   Request ───────────────────> Execute
//   Approval ──┐                    ^
//   Approval ──┴──> AND / OR ───────┘  (approval is optional)
//
// Exactly one request starts the flow: someone holding a role asks for an action. Exactly one Execute step ends it: it
// needs the request, and may also need approval: one Approval step, or several combined by AND / OR gates
// (which may feed each other). The request is made by someone holding a role in one place: a repo, or every one. An
// approval is made by someone holding a role in the repo the request is about, or globally.
//
// STEP_INPUTS holds the rules for what connects to what; checkLink applies them to one new link, and findProblems
// checks a whole flow. To add a kind of step, see src/README.md.

export const STEP_KIND_IDS = ['request', 'approval', 'and', 'or', 'execute'] as const
export type StepKind = (typeof STEP_KIND_IDS)[number]

/** The kinds of step made by someone holding a role. */
export type RoleStepKind = 'request' | 'approval'

export const POLICY_ACTION_IDS = ['sign-commit', 'sign-release-tag'] as const
export type PolicyAction = (typeof POLICY_ACTION_IDS)[number]

/**
 * One step, as the admin set it up. `role` is a role's name, e.g. "developer" (see roles/role.ts). A request's `scope`
 * is where that role applies, and its `action` what the role asks to do.
 */
export type Step =
  | { kind: 'request'; role: string; scope: RoleScope; action: PolicyAction }
  | { kind: 'approval'; role: string }
  | { kind: 'and' | 'or' | 'execute' }

export type FlowStep = Step & { id: string }

/** A link from one step's output to an input of another: `input` is one of STEP_INPUTS[to's kind]'s ids. */
export type FlowLink = { from: string; to: string; input: string }

export type PolicyFlow = { steps: readonly FlowStep[]; links: readonly FlowLink[] }

type StepKindInfo = {
  label: string
  /** Set for a step made by someone holding a role: the label for picking it, e.g. "Which role needs to approve?". */
  roleLabel?: string
  /** Set for a step with an output (every kind but Execute, which ends the flow): what it should lead to. */
  leadsTo?: string
}

export const STEP_KINDS: Record<StepKind, StepKindInfo> = {
  request: { label: 'Request', roleLabel: 'Who can request?', leadsTo: 'an Execute step' },
  approval: { label: 'Approval', roleLabel: 'Which role needs to approve?', leadsTo: 'a Require All, Require Any or Execute step' },
  and: { label: 'Require All', leadsTo: 'a Require All, Require Any or Execute step' },
  or: { label: 'Require Any', leadsTo: 'a Require All, Require Any or Execute step' },
  execute: { label: 'Execute' },
}

/** What each action's policies are called, e.g. in a column heading, or before "for developer (a)" (policyLabel). */
export const POLICY_ACTIONS: Record<PolicyAction, string> = {
  'sign-commit': 'Git Commit Policy',
  'sign-release-tag': 'Release Tag Policy',
}

/** What each action does, e.g. "Create Commit Signing Policy". */
export const ACTION_NAMES: Record<PolicyAction, string> = {
  'sign-commit': 'Commit Signing',
  'sign-release-tag': 'Release Tag Signing',
}

export function needsRole(kind: StepKind): kind is RoleStepKind {
  return STEP_KINDS[kind].roleLabel !== undefined
}

export function hasOutput(kind: StepKind): boolean {
  return STEP_KINDS[kind].leadsTo !== undefined
}

/** An AND or OR gate (Require All and Require Any, to the admin): it combines approvals, and no one makes it. */
export function isGate(kind: StepKind): kind is 'and' | 'or' {
  return kind === 'and' || kind === 'or'
}

/** One input of a kind of step: what may connect to it, and how many links it takes. */
export type StepInput = {
  /** Stable id, stored in each link to it. */
  id: string
  label: string
  /** The kinds of step whose output may connect here, the one it's mainly for first. */
  from: readonly StepKind[]
  /** Fewest links the flow is complete with; 0 makes the input optional. */
  min: number
  /** Most links it takes. */
  max: number
  /** Ends "<step> needs ...", for an input with fewer than `min` links. */
  needs: string
  /** Why a link from any other kind of step is refused. */
  rule: string
}

const APPROVAL_SOURCES: readonly StepKind[] = ['approval', 'and', 'or']

const GATE_INPUT: StepInput = {
  id: 'approvals',
  label: 'Approvals',
  from: APPROVAL_SOURCES,
  min: 2,
  max: Infinity,
  needs: 'at least two inputs, from Approval, Require All or Require Any steps',
  rule: 'Require All and Require Any combine approvals: only Approval, Require All and Require Any steps connect to them.',
}

/** Each kind of step's inputs, top to bottom. A step with none starts a branch of the flow. */
export const STEP_INPUTS: Record<StepKind, readonly StepInput[]> = {
  request: [],
  approval: [],
  and: [GATE_INPUT],
  or: [GATE_INPUT],
  execute: [
    {
      id: 'request',
      label: 'Execute this Request',
      from: ['request'],
      min: 1,
      max: 1,
      needs: 'the request as input',
      rule: "An Execute step's Execute this Request input takes only the flow's request.",
    },
    {
      id: 'approval',
      label: 'Required Approvals',
      from: APPROVAL_SOURCES,
      min: 0,
      max: 1,
      needs: 'an approval',
      rule: "An Execute step's Required Approvals input takes an Approval, Require All or Require Any step.",
    },
  ],
}

/** The step in words, e.g. "Approval by qa", "Require All". */
export function stepName(step: Step): string {
  switch (step.kind) {
    case 'request':
    case 'approval':
      return `${STEP_KINDS[step.kind].label} by ${step.role}`
    case 'and':
    case 'or':
    case 'execute':
      return STEP_KINDS[step.kind].label
  }
}

export type LinkCheck = { ok: true } | { ok: false; reason: string }

/** Whether `link` may be added to the flow, and if not, why not (in words for the admin). */
export function checkLink(flow: PolicyFlow, link: FlowLink): LinkCheck {
  const from = flow.steps.find(step => step.id === link.from)
  const to = flow.steps.find(step => step.id === link.to)
  if (!from || !to) return refuse('That step is no longer in the flow.')
  if (from.id === to.id) return refuse("A step can't connect to itself.")

  const input = STEP_INPUTS[to.kind].find(candidate => candidate.id === link.input)
  if (!input) return refuse(`${stepName(to)} has no input there.`)
  if (!input.from.includes(from.kind)) return refuse(input.rule)

  const into = linksInto(flow, to.id, input.id)
  if (into.some(existing => existing.from === from.id)) return refuse('Those steps are connected already.')
  if (into.length >= input.max) {
    return refuse(`${stepName(to)} already has its ${input.label} input connected.`)
  }
  if (leadsTo(flow, to.id, from.id)) {
    return refuse(`That would make a loop: ${stepName(to)} already leads to ${stepName(from)}.`)
  }
  return { ok: true }
}

/** A flow-wide problem, or one with a step (`stepId`). */
export type FlowProblem = { stepId?: string; message: string }

/** What stops the flow being a complete policy, in words for the admin; empty when it's ready. */
export function findProblems(flow: PolicyFlow): FlowProblem[] {
  const problems: FlowProblem[] = []

  const requests = flow.steps.filter(step => step.kind === 'request').length
  if (requests === 0) problems.push({ message: 'Add a request: every flow starts with exactly one.' })
  if (requests > 1) problems.push({ message: `A flow has exactly one request, and this one has ${requests}.` })

  // A flow with none is caught below: its request leads nowhere.
  const executes = flow.steps.filter(step => step.kind === 'execute').length
  if (executes > 1) problems.push({ message: `A flow has exactly one Execute step, and this one has ${executes}.` })

  for (const step of flow.steps) {
    for (const input of STEP_INPUTS[step.kind]) {
      if (linksInto(flow, step.id, input.id).length < input.min) {
        problems.push({ stepId: step.id, message: `${stepName(step)} needs ${input.needs}.` })
      }
    }
    const { leadsTo: next } = STEP_KINDS[step.kind]
    if (next && !flow.links.some(link => link.from === step.id)) {
      problems.push({ stepId: step.id, message: `${stepName(step)} leads nowhere: connect it to ${next}.` })
    }
  }
  return problems
}

/**
 * How many approvals the flow's Execute step waits for: an Approval step is one, an AND gate needs all of its inputs'
 * (their sum), and an OR gate any one of them (the fewest). 0 when the Execute step needs no approval, or there's none.
 */
export function approvalsNeeded(flow: PolicyFlow): number {
  const execute = flow.steps.find(step => step.kind === 'execute')
  const [approval] = execute ? linksInto(flow, execute.id, 'approval') : []
  return approval ? approvalsFrom(flow, approval.from) : 0
}

// How many approvals the output of step `stepId` stands for. A flow has no loops (checkLink), so this ends.
function approvalsFrom(flow: PolicyFlow, stepId: string): number {
  const step = flow.steps.find(each => each.id === stepId)
  if (step?.kind === 'approval') return 1
  if (!step || !isGate(step.kind)) return 0
  const inputs = linksInto(flow, step.id, GATE_INPUT.id).map(link => approvalsFrom(flow, link.from))
  if (inputs.length === 0) return 0
  return step.kind === 'and' ? inputs.reduce((sum, each) => sum + each, 0) : Math.min(...inputs)
}

function refuse(reason: string): LinkCheck {
  return { ok: false, reason }
}

function linksInto(flow: PolicyFlow, stepId: string, inputId: string): FlowLink[] {
  return flow.links.filter(link => link.to === stepId && link.input === inputId)
}

/** Whether following links forward from `start` reaches `target`. */
function leadsTo(flow: PolicyFlow, start: string, target: string): boolean {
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
