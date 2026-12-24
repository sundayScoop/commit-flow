// The JSON HTTP client every API module builds on, for calls made as the signed-in user. React code gets one from
// useHttpClient().
//
// TideCloak's fetch adds the DPoP proof only when a request carries exactly `Authorization: Bearer <its current
// token>`, so the client asks for the token on every request. Never go around it with the browser's fetch: the
// server would answer 401.

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE'

/** Query string values; undefined values are left out, so optional parameters can be passed as is. */
export type QueryParams = Record<string, string | number | boolean | undefined>

export type RequestOptions = {
  query?: QueryParams
  /** Sent as JSON. */
  body?: unknown
  signal?: AbortSignal
}

/** Options for the shorthand methods, which take the body (if any) as an argument of its own. */
type BodylessOptions = Omit<RequestOptions, 'body'>

/** A successful (2xx) response, for callers that need more than the body. */
export type HttpResponse<T> = {
  status: number
  body: T
}

export type HttpClient = {
  /** The full response, for when the status matters, e.g. 201 against 202. */
  send<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<HttpResponse<T>>
  /** Resolves with the parsed JSON response, or undefined for an empty one (e.g. 201 or 204). */
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>
  get<T>(path: string, options?: BodylessOptions): Promise<T>
  post<T = void>(path: string, body?: unknown, options?: BodylessOptions): Promise<T>
  put<T = void>(path: string, body?: unknown, options?: BodylessOptions): Promise<T>
  delete<T = void>(path: string, options?: BodylessOptions): Promise<T>
}

export type HttpClientConfig = {
  /** Prefix for every path, e.g. "http://localhost:8080/admin/realms/commitflow". No trailing slash. */
  baseUrl: string
  /** TideCloak's DPoP-aware fetch (useTideCloak().fetch). */
  fetch: (url: string, init: RequestInit) => Promise<Response>
  /** The current access token, refreshed if about to expire; null when signed out. */
  getToken: () => Promise<string | null>
}

/** The server answered with a non-2xx status. */
export class HttpError extends Error {
  readonly status: number
  readonly method: HttpMethod
  readonly url: string
  /** The response body: parsed JSON when the server sent JSON, otherwise text. */
  readonly body: unknown

  constructor({ method, url, status, statusText, body }: {
    method: HttpMethod
    url: string
    status: number
    statusText: string
    body: unknown
  }) {
    super(`${method} ${url} failed: ${status} ${serverMessage(body) ?? statusText}`)
    this.name = 'HttpError'
    this.status = status
    this.method = method
    this.url = url
    this.body = body
  }
}

/** No request was sent: there is no signed-in user to send it as. */
export class NotSignedInError extends Error {
  constructor() {
    super('Sign in to continue.')
    this.name = 'NotSignedInError'
  }
}

/** Builds a path with every value URL-encoded, so ids and names can't break out of their segment. */
export function encodedPath(strings: TemplateStringsArray, ...values: (string | number)[]): string {
  return strings.reduce((out, s, i) => out + s + (i < values.length ? encodeURIComponent(values[i]) : ''), '')
}

export function createHttpClient({ baseUrl, fetch, getToken }: HttpClientConfig): HttpClient {
  async function send<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<HttpResponse<T>> {
    const token = await getToken()
    if (!token) throw new NotSignedInError()

    const url = baseUrl + path + queryString(options.query)
    const headers = new Headers()
    headers.set('Accept', 'application/json')
    headers.set('Authorization', `Bearer ${token}`) // TideCloak's fetch upgrades this to DPoP: see the top of the file
    const hasBody = options.body !== undefined
    if (hasBody) headers.set('Content-Type', 'application/json')

    const response = await fetch(url, {
      method,
      headers,
      body: hasBody ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    })

    const body = await readBody(response)
    if (!response.ok) {
      throw new HttpError({ method, url, status: response.status, statusText: response.statusText, body })
    }
    return { status: response.status, body: body as T }
  }

  async function request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T> {
    return (await send<T>(method, path, options)).body
  }

  return {
    send,
    request,
    get: (path, options) => request('GET', path, options),
    post: (path, body, options) => request('POST', path, { ...options, body }),
    put: (path, body, options) => request('PUT', path, { ...options, body }),
    delete: (path, options) => request('DELETE', path, options),
  }
}

function queryString(query: QueryParams | undefined): string {
  if (!query) return ''
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value))
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

// JSON when the server says so, text otherwise, undefined when empty.
async function readBody(response: Response): Promise<unknown> {
  const text = await response.text()
  if (!text) return undefined
  const isJson = response.headers.get('Content-Type')?.includes('json') ?? false
  if (!isJson) return text
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

/** The human-readable part of an error body, as Keycloak-style servers send it. */
export function serverMessage(body: unknown): string | undefined {
  if (typeof body === 'string') return body.slice(0, 200) || undefined
  if (body && typeof body === 'object') {
    const { errorMessage, error } = body as Record<string, unknown>
    if (typeof errorMessage === 'string') return errorMessage
    if (typeof error === 'string') return error
  }
  return undefined
}
