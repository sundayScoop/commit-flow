import ApiErrorMessage from '../../../components/ApiErrorMessage.tsx'
import { listText } from '../../../components/listText.ts'
import { missingRoleMessage } from '../../shared/missingRoleMessage.ts'
import PendingApprovalMessage from '../../shared/PendingApprovalMessage.tsx'
import type { CreateRoleResult, DefaultPolicyResult } from './repoRolesApi.ts'

// How creating roles went, grouped by outcome: "Added developer and qa.", "qa already exists.", ... and then how
// adding their default policies went. (WriteOutcomeMessage says how one write went; this says how several did.)
export default function CreateRolesMessage({ results }: { results: CreateRoleResult[] }) {
  const named = (outcome: CreateRoleResult['outcome']) => results.filter(r => r.outcome === outcome).map(r => r.role)
  const applied = named('applied')
  const pending = named('pending-approval')
  const exists = named('exists')
  const failed = results.filter(r => r.outcome === 'failed')

  return (
    <div className="message-stack">
      {applied.length > 0 && <p className="message" role="status">Added {listText(applied)}.</p>}
      {pending.length > 0 && (
        <PendingApprovalMessage>
          <strong>{listText(pending)} {pending.length === 1 ? 'is' : 'are'} waiting for approval.</strong>
          {' '}{pending.length === 1 ? 'It appears' : 'They appear'} once approved on the Approvals page.
        </PendingApprovalMessage>
      )}
      {exists.length > 0 && (
        <p className="message" role="status">{listText(exists)} already {exists.length === 1 ? 'exists' : 'exist'}.</p>
      )}
      {failed.map(result => result.outcome === 'failed' && (
        <ApiErrorMessage
          key={result.role}
          error={result.error}
          action={`add ${result.role}`}
          forbidden={missingRoleMessage('add roles', 'manage-realm')}
        />
      ))}
      {results.map(result => 'defaultPolicy' in result && result.defaultPolicy && (
        <DefaultPolicyMessage key={`policy:${result.role}`} role={result.role} result={result.defaultPolicy} />
      ))}
    </div>
  )
}

function DefaultPolicyMessage({ role, result }: { role: string; result: DefaultPolicyResult }) {
  switch (result.outcome) {
    case 'added':
      return <p className="message" role="status">Added {role}'s default policy, "{result.policy.name}".</p>
    case 'exists':
      return (
        <p className="message" role="status">
          {role} already requests through the policy "{result.policy.name}", so it gets no default policy.
        </p>
      )
    case 'failed':
      return (
        <ApiErrorMessage error={result.error} action={`add ${role}'s default policy`} forbidden="Your account can't create policies." />
      )
  }
}
