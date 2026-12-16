/**
 * The one HTTP client for the Flask API (`/api/v1`, see backend/docs/api/README.md).
 *
 * - The access token lives only in memory (FRONTEND_RULES §17); the refresh token is an httpOnly
 *   cookie the browser sends to `/auth/refresh`.
 * - On a 401 the client refreshes once (shared by parallel requests) and retries; if that fails it
 *   calls the `onSessionExpired` listener (the auth feature signs the user out) and reads again as
 *   a visitor.
 * - Errors are thrown as `ApiError` with the server's message, written for people.
 */

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly fields: Record<string, string>

  constructor(status: number, code: string, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fields = fields
  }
}

type Session = { accessToken: string }

let baseUrl: string = import.meta.env.VITE_API_BASE_URL || '/api/v1'
let accessToken: string | null = null
let refreshing: Promise<boolean> | null = null
let expiredListener: () => void = () => undefined

/** Tests point the client at the test server. */
export function setApiBase(url: string) {
  baseUrl = url.replace(/\/$/, '')
}

export function apiUrl(path: string) {
  return `${baseUrl}${path}`
}

export function setAccessToken(token: string | null) {
  accessToken = token
}

export function getAccessToken() {
  return accessToken
}

export function onSessionExpired(listener: () => void) {
  expiredListener = listener
}

type Options = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Multipart upload instead of JSON. */
  form?: FormData
  /** `false` for calls that must not trigger a refresh (login, refresh itself). */
  retry?: boolean
  signal?: AbortSignal
}

const FALLBACK = 'Something went wrong. Please try again.'
const OFFLINE = 'Cannot reach the server. Check your connection and try again.'

async function toError(response: Response): Promise<ApiError> {
  let payload: unknown = null
  try {
    payload = await response.json()
  } catch {
    // Not JSON (a proxy error page): fall through to the generic message.
  }
  const error = (payload as { error?: { code?: string; message?: string; fields?: object } } | null)
    ?.error
  const message =
    error?.message ??
    (response.status === 429 ? 'Too many attempts. Please wait a minute and try again.' : FALLBACK)
  return new ApiError(
    response.status,
    error?.code ?? 'error',
    message,
    (error?.fields ?? {}) as Record<string, string>,
  )
}

async function send(path: string, options: Options): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (accessToken) headers.Authorization = `Bearer ${accessToken}`
  let body: BodyInit | undefined
  if (options.form) body = options.form
  else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(options.body)
  }
  try {
    return await fetch(apiUrl(path), {
      method: options.method ?? 'GET',
      headers,
      body,
      credentials: 'include',
      signal: options.signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new ApiError(0, 'offline', OFFLINE)
  }
}

/** Asks for a new access token with the refresh cookie. One call at a time. */
export function refreshAccessToken(): Promise<boolean> {
  refreshing ??= (async () => {
    try {
      const response = await send('/auth/refresh', { method: 'POST' })
      if (!response.ok) return false
      const session = (await response.json()) as Session
      accessToken = session.accessToken
      return true
    } catch {
      return false
    } finally {
      refreshing = null
    }
  })()
  return refreshing
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  let response = await send(path, options)
  if (response.status === 401 && options.retry !== false && accessToken) {
    if (await refreshAccessToken()) response = await send(path, options)
    else {
      accessToken = null
      expiredListener()
      // Pages everyone may see still load, now as a visitor.
      if ((options.method ?? 'GET') === 'GET') response = await send(path, options)
    }
  }
  if (!response.ok) throw await toError(response)
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

/** Downloads a file that needs the signed-in user (e.g. a prompt pack) and returns a `blob:` URL. */
export async function requestBlob(path: string): Promise<string> {
  let response = await send(path, {})
  if (response.status === 401 && accessToken && (await refreshAccessToken())) {
    response = await send(path, {})
  }
  if (!response.ok) throw await toError(response)
  return URL.createObjectURL(await response.blob())
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: body ?? {} }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body: body ?? {} }),
  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: body ?? {} }),
  delete: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'DELETE', ...(body === undefined ? {} : { body }) }),
  upload: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', form }),
}
