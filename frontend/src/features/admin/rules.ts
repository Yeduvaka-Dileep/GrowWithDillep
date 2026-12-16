/**
 * Admin permission rules. The client copy of what the server enforces on every admin request; the
 * commands call these before changing anything. Each returns `null` when allowed, or the
 * reason shown to the admin.
 */
import { hasPermission, type Account, type AdminRole, type User } from '@/features/auth'

import type { MediaKind } from './types'

/** Roles an owner can give. Ownership itself is not handed out from the panel. */
export const ASSIGNABLE_ROLES: readonly AdminRole[] = ['co_admin', 'editor', 'support', 'finance']

/** Add, change or remove someone's staff role. `nextRole: null` removes staff access. */
export function checkRoleChange(params: {
  actor: User
  target: Account
  nextRole: AdminRole | null
  accounts: readonly Account[]
}): string | null {
  const { actor, target, nextRole, accounts } = params
  if (!hasPermission(actor, 'admins.manage')) {
    return 'Only the admin (owner) can add or remove co-admins.'
  }
  if (actor.id === target.id) return 'You cannot change your own role.'
  if (target.adminRole === 'owner' && actor.adminRole !== 'owner') {
    return 'Co-admins cannot change or remove the admin.'
  }
  if (nextRole === 'owner') return 'Ownership cannot be assigned from the admin panel.'
  if (target.adminRole === 'owner') {
    const owners = accounts.filter((a) => a.adminRole === 'owner' && a.status === 'active')
    if (owners.length <= 1) return 'The last admin (owner) cannot be removed.'
  }
  if (nextRole && target.status === 'blocked') {
    return 'This account is restricted. Unrestrict it before giving it a staff role.'
  }
  return null
}

/** Restrict (block) or unrestrict a user account. */
export function checkRestriction(params: {
  actor: User
  target: Account
  restrict: boolean
  reason?: string
}): string | null {
  const { actor, target, restrict, reason } = params
  if (!hasPermission(actor, 'users.manage')) {
    return 'Only the admin (owner) can restrict user accounts.'
  }
  if (actor.id === target.id) return 'You cannot restrict your own account.'
  if (restrict && target.adminRole) {
    return 'Remove this person’s staff role before restricting the account.'
  }
  if (restrict && (reason ?? '').trim().length < 5) {
    return 'Give a short reason (at least 5 characters). It is kept in the activity log.'
  }
  return null
}

export const MAX_GRANT_DAYS = 3650

/** Give a user access to a course or section by hand. */
export function checkGrant(params: {
  actor: User
  target: Account
  validityDays: number | null
  fixedEndsAt: string | null
  now: number
}): string | null {
  const { actor, target, validityDays, fixedEndsAt, now } = params
  if (!hasPermission(actor, 'access.grant')) return 'You do not have permission to give access.'
  if (target.status === 'blocked') {
    return 'This account is restricted. Unrestrict it before giving access.'
  }
  if (fixedEndsAt) {
    return Date.parse(fixedEndsAt) > now ? null : 'The end date must be in the future.'
  }
  if (!validityDays || !Number.isInteger(validityDays) || validityDays < 1) {
    return 'Enter the number of days (1 or more).'
  }
  if (validityDays > MAX_GRANT_DAYS)
    return `Access can be given for at most ${MAX_GRANT_DAYS} days.`
  return null
}

export type MediaRule = { label: string; extensions: readonly string[]; maxMb: number }

/**
 * Accepted uploads: **any format**. Known types get their own kind and size limit; everything else
 * (zip, epub, csv…) becomes a `file` lesson. Paid courses are converted for protected viewing on the
 * server (video → encrypted HLS, PDF/documents → page images), so no original file of a paid course
 * reaches a learner; free courses also keep the original for download.
 */
export const MEDIA_RULES: Record<MediaKind, MediaRule> = {
  video: { label: 'Video', extensions: ['mp4', 'mov', 'm4v', 'webm', 'mkv'], maxMb: 4096 },
  audio: { label: 'Audio', extensions: ['mp3', 'm4a', 'aac', 'wav', 'ogg'], maxMb: 500 },
  pdf: { label: 'PDF', extensions: ['pdf'], maxMb: 200 },
  document: {
    label: 'Document',
    extensions: ['doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'odt', 'odp', 'ods', 'txt', 'rtf'],
    maxMb: 100,
  },
  image: { label: 'Image', extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'], maxMb: 20 },
  // Any other format; the extensions listed are only examples.
  file: { label: 'Other file', extensions: ['zip', 'epub', 'csv', 'md'], maxMb: 500 },
}

/**
 * Never accepted: programs and scripts (they could harm learners' devices) and SVG / HTML (they can
 * run scripts in the browser).
 */
export const BLOCKED_EXTENSIONS: readonly string[] = [
  'exe',
  'msi',
  'bat',
  'cmd',
  'com',
  'scr',
  'ps1',
  'vbs',
  'sh',
  'apk',
  'dll',
  'jar',
  'js',
  'mjs',
  'html',
  'htm',
  'svg',
  'php',
]

const MB = 1024 * 1024

/** Decides the media kind from the file name and checks the size limit. */
export function classifyFile(
  name: string,
  sizeBytes: number,
): { ok: true; kind: MediaKind } | { ok: false; reason: string } {
  const extension = name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : ''
  if (!extension || BLOCKED_EXTENSIONS.includes(extension)) {
    return { ok: false, reason: `“${name}”: this file type is not allowed.` }
  }
  const entry = (Object.entries(MEDIA_RULES) as [MediaKind, MediaRule][]).find(
    ([kind, rule]) => kind !== 'file' && rule.extensions.includes(extension),
  )
  const [kind, rule]: [MediaKind, MediaRule] = entry ?? ['file', MEDIA_RULES.file]
  if (sizeBytes === 0) return { ok: false, reason: `“${name}” is empty.` }
  if (sizeBytes > rule.maxMb * MB) {
    return { ok: false, reason: `“${name}” is larger than ${rule.maxMb} MB (${rule.label} limit).` }
  }
  return { ok: true, kind }
}
