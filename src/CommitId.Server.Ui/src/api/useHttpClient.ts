import { useMemo } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { createHttpClient, type HttpClient } from './httpClient.ts'

/**
 * An HttpClient for `baseUrl` that sends requests as the signed-in user, through TideCloak's DPoP-aware
 * fetch. Use '' for CommitId.Server (same origin). For TideCloak's admin API use useTideCloakAdmin().
 * While no one is signed in, requests fail with NotSignedInError without reaching the network.
 *
 * A new client is made when TideCloak's session changes (sign-in, token refresh), so keep it out of effect
 * dependencies unless rerunning on those is what you want; event handlers can use it freely.
 */
export function useHttpClient(baseUrl: string): HttpClient {
  const { fetch, getToken, authenticated } = useTideCloak()

  return useMemo(() => createHttpClient({
    baseUrl,
    fetch,
    // getToken() logs an error of its own when TideCloak has not started yet; don't ask until there is a session.
    getToken: async () => (authenticated ? getToken() : null),
  }), [baseUrl, fetch, getToken, authenticated])
}
