import { api } from '@/api/http'

/**
 * Seals password fields before they are sent, so a typed password never shows in the browser's
 * Network tab, HAR files or request logs (HTTPS still encrypts everything on the way). The other
 * half, and the full description, is `backend/app/core/sealed.py`.
 */
const CONTEXT = new TextEncoder().encode('password-seal:v1')
const CURVE = { name: 'ECDH', namedCurve: 'P-256' }

export type PasswordFields = { password?: string; currentPassword?: string; newPassword?: string }
export type Sealed = { key: string; iv: string; data: string }

const toBase64 = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0))

async function seal(fields: PasswordFields): Promise<Sealed> {
  // Browsers offer encryption only on https:// and localhost.
  const subtle = globalThis.crypto?.subtle
  if (!subtle) {
    throw new Error(
      'This page is not secure, so your password was not sent. Open it with https://.',
    )
  }
  const server = await api.get<{ publicKey: string; challenge: string }>('/auth/password-key')
  const serverKey = await subtle.importKey('raw', fromBase64(server.publicKey), CURVE, false, [])
  const own = await subtle.generateKey(CURVE, false, ['deriveBits'])
  const shared = await subtle.deriveBits({ name: 'ECDH', public: serverKey }, own.privateKey, 256)
  const secret = await subtle.importKey('raw', shared, 'HKDF', false, ['deriveKey'])
  const key = await subtle.deriveKey(
    { name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(), info: CONTEXT },
    secret,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  )
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const content = new TextEncoder().encode(
    JSON.stringify({ challenge: server.challenge, ...fields }),
  )
  const data = await subtle.encrypt({ name: 'AES-GCM', iv, additionalData: CONTEXT }, key, content)
  return {
    key: toBase64(await subtle.exportKey('raw', own.publicKey)),
    iv: toBase64(iv),
    data: toBase64(data),
  }
}

/** The request body with its password fields replaced by one `sealed` part. */
export async function withSealedPasswords<T extends PasswordFields>(
  input: T,
): Promise<Omit<T, keyof PasswordFields> & { sealed?: Sealed }> {
  const { password, currentPassword, newPassword, ...rest } = input
  const fields = { password, currentPassword, newPassword }
  const hasPassword = Object.values(fields).some((value) => value !== undefined)
  return hasPassword ? { ...rest, sealed: await seal(fields) } : rest
}
