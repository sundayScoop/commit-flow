import { listText } from '../../components/listText.ts'

/**
 * What to say for a 403: what the account can't do, and the role it needs.
 *
 *   missingRoleMessage('add users', 'manage-users')
 */
export function missingRoleMessage(what: string, ...roles: [string, ...string[]]): string {
  return `Your account can't ${what}. It needs the ${listText(roles)} role${roles.length > 1 ? 's' : ''} of realm-management.`
}
