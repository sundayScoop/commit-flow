import type { TriggerFlow } from './triggerFlow.ts'

// A table cell with how many roles a trigger flow is connected to, and a button to connect more.
export default function ConnectedRolesCell({ triggerFlow }: { triggerFlow: TriggerFlow }) {
  const count = triggerFlow.triggerRoles.length
  return (
    <span className="connected-roles">
      {count > 0 && count}
      {/* TODO: connect roles. Greyed out until it can. */}
      <button className="btn btn-secondary btn-small" type="button" aria-disabled="true">
        {count > 0 ? 'Connect More >' : 'Connect Role'}
        <span className="visually-hidden">: {triggerFlow.name}</span>
      </button>
    </span>
  )
}
