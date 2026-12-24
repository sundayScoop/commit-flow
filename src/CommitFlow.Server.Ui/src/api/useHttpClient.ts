import { useMemo } from 'react'
import { useTideCloak } from '@tidecloak/react'
import { createHttpClient, type HttpClient } from './httpClient.ts'

/**
 * An HttpClient that sends requests as the signed-in user. Use '' for CommitFlow.Server.
 *
 * The client changes with each token refresh, so keep it out of effect dependencies.
 */
export function useHttpClient(baseUrl: string): HttpClient {
  const { fetch, getToken, authenticated } = useTideCloak()

  return useMemo(() => createHttpClient({
    baseUrl,
    fetch,
    // Don't ask before there is a session: getToken() would log an error.
    getToken: async () => (authenticated ? getToken() : null),
  }), [baseUrl, fetch, getToken, authenticated])
}
