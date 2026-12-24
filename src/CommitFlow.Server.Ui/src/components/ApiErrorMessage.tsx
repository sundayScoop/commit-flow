import { HttpError, NotSignedInError } from '../api/httpClient.ts'
import { errorText } from './errorText.ts'

type ApiErrorMessageProps = {
  error: unknown
  /** What failed, completing "Could not ...", e.g. "search users". */
  action: string
  /** Shown for a 403: say which permission is missing. */
  forbidden: string
}

// A failed API call, in words: signed out, not allowed, or the server's own message.
export default function ApiErrorMessage({ error, action, forbidden }: ApiErrorMessageProps) {
  return <p className="message error" role="alert">{describe(error, action, forbidden)}</p>
}

function describe(error: unknown, action: string, forbidden: string) {
  if (error instanceof NotSignedInError) {
    return <>You're not signed in. <a href="/login">Sign in</a> to {action}.</>
  }
  if (error instanceof HttpError && error.status === 403) return forbidden
  return `Could not ${action}: ${errorText(error)}`
}
