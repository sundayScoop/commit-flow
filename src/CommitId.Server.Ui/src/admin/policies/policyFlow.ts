// What a policy's flow is, independent of any screen or diagram library. No React and no network in here.
//
// A policy says what has to happen before an action (signing a git commit or a release tag) is carried out. Its
// flow is a set of steps joined by links, each link from one step's output to an input of the next:
//
//   Request ───────────────────> Execute ──> Action
//   Approval ──┐                    ^
//   Approval ──┴──> AND / OR ───────┘  (approval is optional)
//
// Exactly one request starts the flow. An Execute step needs the request, and may also need approval: one Approval
// step, or several combined by AND / OR gates (which may feed each other). An action follows an Execute step.
// Request, Approval and Execute steps are each made by someone holding a given role in the repo.
//
// STEP_INPUTS holds the rules for what connects to what; checkLink applies them to one new link, and findProblems
// checks a whole flow. To add a kind of step: add it to STEP_KIND_IDS, STEP_KINDS and STEP_INPUTS, and to Step.

export const STEP_KIND_IDS = ['request', 'approval', 'and', 'or', 'execute', 'action'] as const
export type StepKind = (typeof STEP_KIND_IDS)[number]

/** The kinds of step made by someone holding a repo role. */
export type RoleStepKind = 'request' | 'approval' | 'execute'

export const POLICY_ACTION_IDS = ['sign-commit', 'sign-release-tag'] as const
export type PolicyAction = (typeof POLICY_ACTION_IDS)[number]

/** One step, as the admin set it up. `role` is a role within the repo, e.g. "developer" (see repos/repo.ts). */
export type Step =
  | { kind: RoleStepKind; role: string }
  | { kind: 'and' | 'or' }
  | { kind: 'action'; action: PolicyAction }

export type FlowStep = Step & { id: string }

/** A link from one step's output to an input of another: `input` is one of STEP_INPUTS[to's kind]'s ids. */
export type FlowLink = { from: string; to: string; input: string }

export type PolicyFlow = { steps: readonly FlowStep[]; links: readonly FlowLink[] }

type StepKindInfo = {
  label: string
  /** Set for a step made by someone holding a repo role: the label for picking it, e.g. "Approved by". */
  roleLabel?: string
  /** Set for a step with an output (every kind but an action, which ends the flow): what it should lead to. */
  leadsTo?: string
}

export const STEP_KINDS: Record<StepKind, StepKindInfo> = {
  request: { label: 'Request', roleLabel: 'Requested by', leadsTo: 'an Execute step' },
  approval: { label: 'Approval', roleLabel: 'Approved by', leadsTo: 'a gate or an Execute step' },
  and: { label: 'AND gate', leadsTo: 'another gate or an Execute step' },
  or: { label: 'OR gate', leadsTo: 'another gate or an Execute step' },
  execute: { label: 'Execute', roleLabel: 'Executed by', leadsTo: 'an action' },
  action: { label: 'Action' },
}

export const POLICY_ACTIONS: Record<PolicyAction, string> = {
  'sign-commit': 'Sign git commit',
  'sign-release-tag': 'Sign release tag',
}

export function needsRole(kind: StepKind): kind is RoleStepKind {
  return STEP_KINDS[kind].roleLabel !== undefined
}

export function hasOutput(kind: StepKind): boolean {
  return STEP_KINDS[kind].leadsTo !== undefined
}

/** One input of a kind of step: what may connect to it, and how many links it takes. */
export type StepInput = {
  /** Stable id, stored in each link to it. */
  id: string
  label: string
  /** The kinds of step whose output may connect here. */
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
  needs: 'at least two inputs, from Approval steps or other gates',
  rule: 'An AND or OR gate combines approvals: only Approval steps and other gates connect to it.',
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
      label: 'Request',
      from: ['request'],
      min: 1,
      max: 1,
      needs: 'the request as input',
      rule: "An Execute step's Request input takes only the flow's request.",
    },
    {
      id: 'approval',
      label: 'Approval',
      from: APPROVAL_SOURCES,
      min: 0,
      max: 1,
      needs: 'an approval',
      rule: "An Execute step's Approval input takes an Approval step or an AND / OR gate.",
    },
  ],
  action: [
    {
      id: 'execute',
      label: 'Execute',
      from: ['execute'],
      min: 1,
      max: 1,
      needs: 'an Execute step as input',
      rule: 'An action takes its input only from an Execute step.',
    },
  ],
}

/** The step in words, e.g. "Approval by qa", "AND gate", "Sign git commit". */
export function stepName(step: Step): string {
  switch (step.kind) {
    case 'request':
    case 'approval':
    case 'execute':
      return `${STEP_KINDS[step.kind].label} by ${step.role}`
    case 'and':
    case 'or':
      return STEP_KINDS[step.kind].label
    case 'action':
      return POLICY_ACTIONS[step.action]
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
  if (into.length >= input.max) return refuse(`${stepName(to)} already has its ${input.label.toLowerCase()} input connected.`)
  if (leadsTo(flow, to.id, from.id)) return refuse(`That would make a loop: ${stepName(to)} already leads to ${stepName(from)}.`)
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
  if (!flow.steps.some(step => step.kind === 'action')) {
    problems.push({ message: 'Add an action: it is what the policy allows once the flow is complete.' })
  }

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
