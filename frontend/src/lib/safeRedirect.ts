/**
 * Returns `next` only if it is a same-site path (prevents open redirects after login).
 * "/library" → "/library"; "https://evil.com", "//evil.com" → fallback.
 */
export function safeRedirectPath(next: string | null | undefined, fallback = '/'): string {
  if (!next) return fallback
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback
  return next
}
