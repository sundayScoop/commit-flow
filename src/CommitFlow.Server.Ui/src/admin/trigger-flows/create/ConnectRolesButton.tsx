import { useState } from 'react'
import { classNames } from '../../../components/classNames.ts'
import { closeModal } from '../../../components/closeModal.ts'
import LineIcon from '../../../components/LineIcon.tsx'
import Modal from '../../../components/Modal.tsx'
import TabCount from '../../../components/TabCount.tsx'
import { roleLabel, type Role } from '../../roles/role.ts'
import RoleSearch from '../../roles/RoleSearch.tsx'

type ConnectRolesButtonProps = {
  /** The roles connected so far. */
  connected: readonly Role[]
  onChange: (connected: readonly Role[]) => void
  /** Find only this repo's own roles; every role if not given. */
  repoName?: string | null
  /** Draw the eye to the button with a shine across it. */
  shining: boolean
  /** The shine is over, or the button was pressed. */
  onShineEnd: () => void
}

// Opens a modal to find roles and connect them to the trigger flow being drawn. Shows how many are connected.
export default function ConnectRolesButton({ connected, onChange, repoName, shining, onShineEnd }: ConnectRolesButtonProps) {
  const [open, setOpen] = useState(false)

  function click() {
    onShineEnd()
    setOpen(true)
  }

  function action(role: Role) {
    const others = connected.filter(each => each.realmRoleName !== role.realmRoleName)
    const isConnected = others.length < connected.length
    const label = isConnected ? 'Disconnect' : 'Connect'
    return (
      <button
        className={`btn btn-small ${isConnected ? 'btn-tinted' : 'btn-secondary'}`}
        type="button"
        aria-label={`${label} ${roleLabel(role)}`}
        onClick={() => onChange(isConnected ? others : [...connected, role])}
      >
        {label}
      </button>
    )
  }

  return (
    <>
      <button
        className={classNames('btn', 'btn-secondary', shining && 'is-shining')}
        type="button"
        aria-haspopup="dialog"
        onClick={click}
        onAnimationEnd={onShineEnd}
      >
        {buttonLabel(connected.length)}
        <TabCount count={connected.length} />
        <LineIcon name="chevron-down" />
      </button>
      {open && (
        <Modal title="Connect roles" onClose={() => setOpen(false)}>
          <RoleSearch action={action} createInNewTab repoName={repoName} />
          <div className="modal-actions">
            <button className="btn btn-primary" type="button" onClick={e => closeModal(e.currentTarget)}>Close</button>
          </div>
        </Modal>
      )}
    </>
  )
}

// What the button says, before the count.
function buttonLabel(count: number): string {
  if (count === 0) return 'Connect Roles'
  return count === 1 ? 'Connected Role' : 'Connected Roles'
}
