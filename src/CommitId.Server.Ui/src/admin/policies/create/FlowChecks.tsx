import { useId } from 'react'
import type { FlowProblem } from '../policyFlow.ts'

// Beside the diagram: what still stops the flow being a complete policy (findProblems in policyFlow.ts), updated as
// the admin draws, or that it's ready. Not a live region: it changes with every edit, and reading each change out
// would drown the rest.
export default function FlowChecks({ problems }: { problems: readonly FlowProblem[] }) {
  const headingId = useId()
  return (
    <section className="flow-panel flow-checks" aria-labelledby={headingId}>
      <h3 id={headingId} className="flow-panel-title">Checks</h3>
      {problems.length === 0 ? (
        <p className="message flow-checks-ok">The flow follows every rule.</p>
      ) : (
        <ul className="flow-checks-list">
          {/* A step has at most one problem with each wording, so the pair is unique. */}
          {problems.map(problem => <li key={`${problem.stepId ?? ''}:${problem.message}`}>{problem.message}</li>)}
        </ul>
      )}
    </section>
  )
}
