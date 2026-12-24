// CommitFlow.Server's first-time setup. The one API called with the browser's own fetch: it is needed before there is
// a TideCloak config, and so before anyone can sign in.

/** What setup has to do next. The app itself runs from 'ApproveServer' on. */
export type SetupStep = 'SignIn' | 'License' | 'LinkAccount' | 'Finish' | 'ApproveServer' | 'Done'

export async function getSetupStep(signal?: AbortSignal): Promise<SetupStep> {
  const { step } = await send<{ step: SetupStep }>('GET', '', undefined, signal)
  return step
}

/** Signs in to setup, as the user the realm comes with. */
export function signInToSetup(credentials: { username: string; password: string }): Promise<void> {
  return send('POST', '/sign-in', credentials)
}

/** Gets the realm its Tide license. */
export function getLicense(license: { email: string; acceptTerms: boolean }): Promise<void> {
  return send('POST', '/license', license)
}

/** A link to create or link the Tide account of the user who becomes the Tide admin. */
export async function createSetupLink(): Promise<string> {
  const { url } = await send<{ url: string }>('POST', '/link')
  return url
}

/** Turns on IGA, makes the Tide admin, and starts the app. Takes a minute or so. */
export function finishSetup(): Promise<void> {
  return send('POST', '/finish')
}

async function send<T>(method: 'GET' | 'POST', path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/setup${path}`, {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal,
  })
  const text = await response.text()
  if (!response.ok) throw new Error(problemDetail(text) ?? `The server answered ${response.status}.`)
  return (text ? JSON.parse(text) : undefined) as T
}

// The words of an ASP.NET Core error response.
function problemDetail(text: string): string | undefined {
  try {
    const { detail } = JSON.parse(text) as { detail?: string }
    return detail
  } catch {
    return undefined
  }
}
