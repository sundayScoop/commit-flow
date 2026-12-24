import type { HttpClient } from '../../api/httpClient.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { useAction, type ActionOptions } from '../../hooks/useAction.ts'

/**
 * useAction for TideCloak's admin API: the action gets the admin client first.
 *
 *   const create = useAdminAction(createUser, { onDone: reloadIfApplied })
 */
export function useAdminAction<Input, Result>(
  action: (admin: HttpClient, input: Input) => Promise<Result>,
  options?: ActionOptions<Input, Result>,
) {
  const admin = useTideCloakAdmin()
  return useAction((input: Input) => action(admin, input), options)
}
