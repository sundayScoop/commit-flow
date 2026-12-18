import { useTideCloak } from '@tidecloak/react'
import type { EnclaveSigner } from './changeRequests.ts'

/** The admin closed or declined the Tide approval window. */
export class EnclaveDeclinedError extends Error {
  constructor() {
    super('The approval was declined in the Tide window.')
    this.name = 'EnclaveDeclinedError'
  }
}

/**
 * Signs change requests in the Tide enclave as the signed-in admin, for approveChangeRequest(). Opens Tide's
 * approval window, where the admin reviews and signs the request.
 */
export function useEnclaveSigner(): EnclaveSigner {
  const { approveTideRequests } = useTideCloak()

  return async (changeRequestId, requestModel) => {
    const [result] = await approveTideRequests([{ id: changeRequestId, request: fromBase64(requestModel) }])
    if (result?.approved) return toBase64(result.approved.request)
    throw new EnclaveDeclinedError()
  }
}

function fromBase64(base64: string): Uint8Array {
  const binary = atob(base64)
  return Uint8Array.from(binary, c => c.charCodeAt(0))
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}
