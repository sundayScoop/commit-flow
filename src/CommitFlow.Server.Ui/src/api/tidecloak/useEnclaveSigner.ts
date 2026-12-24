import { useTideCloak } from '@tidecloak/react'
import type { EnclaveSigner } from './changeRequests.ts'

/** Signs change requests in a Tide approval window, as the signed-in admin. */
export function useEnclaveSigner(): EnclaveSigner {
  const { approveTideRequests } = useTideCloak()

  return async approvals => {
    const results = await approveTideRequests(
      approvals.map(({ changeRequestId, requestModel }) => ({ id: changeRequestId, request: fromBase64(requestModel) })),
    )
    const signed = new Map<string, string>()
    for (const result of results) {
      if (result.approved) signed.set(result.id, toBase64(result.approved.request))
    }
    return signed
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
