// A small JSON HTTP client for calls made as the signed-in user. Framework-free: React code gets one from
// useHttpClient(), which supplies TideCloak's fetch and token. Every API module builds on this.
//
// How DPoP works here: TideCloak's fetch turns a request into a DPoP request (Authorization: DPoP <token>
// plus a signed DPoP proof, with nonce retries) only when the request carries exactly
// `Authorization: Bearer <the token it currently holds>`. Anything else goes out untouched, and a
// DPoP-bound token sent as plain Bearer is rejected with 401. So the client asks for the current token
// on every request and sets that header. Never send requests around this client with the browser's fetch.

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** Query string values; undefined values are left out, so optional parameters can be passed as is. */
export type QueryParams = Record<string, string | number | boolean | undefined>

export type RequestOptions = {
  query?: QueryParams
  /** Sent as JSON. */
  body?: unknown
  headers?: HeadersInit
  signal?: AbortSignal
}

/** Options for the shorthand methods, which take the body (if any) as an argument of its own. */
type BodylessOptions = Omit<RequestOptions, 'body'>

/** A successful (2xx) response, for callers that need more than the body. */
export type HttpResponse<T> = {
  status: number
  headers: Headers
  body: T
}

export type HttpClient = {
  /**
   * The full response: use it when the status or headers matter, e.g. 201 against 202, or a Location header.
   * Rejects with HttpError for a non-2xx status, like the methods below.
   */
  send<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<HttpResponse<T>>
  /** Resolves with the parsed JSON response, or undefined for an empty one (e.g. 201 or 204). */
  request<T>(method: HttpMethod, path: string, options?: RequestOptions): Promise<T>
  get<T>(path: string, options?: BodylessOptions): Promise<T>
  post<T = void>(path: string, body?: unknown, options?: BodylessOptions): Promise<T>
  put<T = void>(path: string, body?: unknown, options?: BodylessOptions): Promise<T>
  patch<T = void>(path: string, body?: unknown, options?: BodylessOptions): Promise<T>
  delete<T = void>(path: string, options?: BodylessOptions): Promise<T>
}

export type HttpClientConfig = {
  /** Prefix for every path, e.g. "http://localhost:8080/admin/realms/idcommit". No trailing slash. */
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

/**
 * Builds a path with every interpolated value URL-encoded, so ids and names cannot break out of their
 * segment: encodedPath`/roles/${'repo:a/b'}` is "/roles/repo%3Aa%2Fb".
 */
export function encodedPath(strings: TemplateStringsArray, ...values: (string | number)[]): string {
  return strings.reduce((out, s, i) => out + s + (i < values.length ? encodeURIComponent(values[i]) : ''), '')
}

export function createHttpClient({ baseUrl, fetch, getToken }: HttpClientConfig): HttpClient {
  async function send<T>(method: HttpMethod, path: string, options: RequestOptions = {}): Promise<HttpResponse<T>> {
    const token = await getToken()
    if (!token) throw new NotSignedInError()

    const url = baseUrl + path + queryString(options.query)
    const headers = new Headers(options.headers)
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
    return { status: response.status, headers: response.headers, body: body as T }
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
    patch: (path, body, options) => request('PATCH', path, { ...options, body }),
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

/** The human-readable part of an error body. Keycloak-style servers send {"errorMessage"} or {"error"}. */
export function serverMessage(body: unknown): string | undefined {
  if (typeof body === 'string') return body.slice(0, 200) || undefined
  if (body && typeof body === 'object') {
    const { errorMessage, error } = body as Record<string, unknown>
    if (typeof errorMessage === 'string') return errorMessage
    if (typeof error === 'string') return error
  }
  return undefined
}
