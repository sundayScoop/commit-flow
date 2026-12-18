import type { HttpClient } from '../../api/httpClient.ts'
import { useTideCloakAdmin } from '../../api/tidecloak/useTideCloakAdmin.ts'
import { useAction, type ActionOptions } from '../../hooks/useAction.ts'

/**
 * useAction for a call to TideCloak's admin API: the action is given the admin client first, so an api/ function
 * that takes (admin, input) fits as it is.
 *
 *   const create = useAdminAction(createRepo, { onDone: reloadIfApplied })   // createRepo(admin, name)
 *   void create.run('commit-id')
 */
export function useAdminAction<Input, Result>(
  action: (admin: HttpClient, input: Input) => Promise<Result>,
  options?: ActionOptions<Input, Result>,
) {
  const admin = useTideCloakAdmin()
  return useAction((input: Input) => action(admin, input), options)
}
