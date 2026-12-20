import { useState } from 'react'
import { isTideLinked, UserNotCommittedError } from '../../api/tidecloak/tideAccounts.ts'
import { displayName, type TideCloakUser } from '../../api/tidecloak/users.ts'
import ApiErrorMessage from '../../components/ApiErrorMessage.tsx'
import LoadingBar from '../../components/LoadingBar.tsx'
import Modal from '../../components/Modal.tsx'
import TextField from '../../components/TextField.tsx'
import { missingRoleMessage } from '../shared/missingRoleMessage.ts'
import { useTideInvite, type CopyState } from './useTideInvite.ts'

// The Users table's "Tide" cell: "Linked" for a user who has linked a Tide account; otherwise a button that
// opens a modal with an invite link for them to do it.
export default function TideLinkCell({ user }: { user: TideCloakUser }) {
  const [open, setOpen] = useState(false)
  const name = displayName(user)

  if (isTideLinked(user)) return <>Linked</>

  return (
    <>
      <button
        className="btn btn-secondary btn-small"
        type="button"
        aria-label={`Get Tide link for ${name}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        Get link
      </button>
      {open && <TideLinkModal userId={user.id} name={name} onClose={() => setOpen(false)} />}
    </>
  )
}

function TideLinkModal({ userId, name, onClose }: { userId: string; name: string; onClose: () => void }) {
  const { state, copy, copyLink } = useTideInvite(userId)

  return (
    <Modal title={`Tide link for ${name}`} onClose={onClose}>
      {state.status === 'creating' && (
        <>
          <LoadingBar />
          <p className="message" role="status">Making a link...</p>
        </>
      )}

      {state.status === 'failed' && (
        state.error instanceof UserNotCommittedError
          ? (
            <p className="message error" role="alert">
              {name} is waiting for approval. Approve their Create User request on the Approvals page, then try again.
            </p>
          )
          : (
            <ApiErrorMessage
              error={state.error}
              action="make a Tide link"
              forbidden={missingRoleMessage('make Tide links', 'manage-users')}
            />
          )
      )}

      {state.status === 'ready' && (
        <>
          <p className="message">
            Send this link to {name}. They open it to link their Tide account, and it then brings them back here to
            sign in with Tide. It works until {formatTime(state.invite.expiresAt)}. Anyone with the link can use it, so send it only to them.
          </p>
          <TextField
            label="Link"
            value={state.invite.url}
            onChange={() => {}}
            readOnly
            spellCheck={false}
            onFocus={e => e.target.select()}
            trailing={<button className="btn btn-primary" type="button" onClick={() => void copyLink()}>Copy</button>}
          />
          <CopyMessage copy={copy} />
        </>
      )}
    </Modal>
  )
}

function CopyMessage({ copy }: { copy: CopyState }) {
  switch (copy) {
    case 'idle': return null
    case 'copied': return <p className="message" role="status">Copied.</p>
    case 'failed': return <p className="message error" role="alert">Couldn't copy it. Select the link and copy it yourself.</p>
  }
}

// e.g. "9:41 PM" today, or "18 Dec, 9:41 AM" on another day: in the admin's own time zone and format.
function formatTime(date: Date): string {
  const sameDay = date.toDateString() === new Date().toDateString()
  return date.toLocaleString(undefined, sameDay
    ? { hour: 'numeric', minute: '2-digit' }
    : { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
}
