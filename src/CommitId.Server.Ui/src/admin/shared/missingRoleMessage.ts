import { listText } from '../../components/listText.ts'

/**
 * What to say when TideCloak answers 403: what the account can't do, and the realm-management roles it needs.
 * For ApiErrorMessage's and SearchResults' `forbidden`.
 *
 *   missingRoleMessage('add users', 'manage-users')
 *   // "Your account can't add users. It needs the manage-users role of realm-management."
 */
export function missingRoleMessage(what: string, ...roles: [string, ...string[]]): string {
  return `Your account can't ${what}. It needs the ${listText(roles)} role${roles.length > 1 ? 's' : ''} of realm-management.`
}
