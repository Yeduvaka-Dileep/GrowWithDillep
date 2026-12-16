import type { CourseType, LessonKind } from '@/features/catalog'
import type { AccessInfo } from '@/features/library'

import type { DownloadState, LessonPolicy } from './types'

/** Kinds that make sense on paper (a video or a zip does not). */
const PRINTABLE: readonly LessonKind[] = ['pdf', 'document', 'image', 'article']

/**
 * The content rule of the platform, per lesson:
 *
 * | Course | Learner                         | Open | Download to device | Print | Save to account |
 * | ------ | ------------------------------- | :--: | :----------------: | :---: | :-------------: |
 * | Free   | signed in                       |  ✅  |         ✅         |  ✅*  |        —        |
 * | Paid   | access (owned/expiring/admin)   |  ✅  |         —          |   —   |       ✅        |
 * | Paid   | no access, lesson is a preview  |  ✅  |         —          |   —   |        —        |
 * | Paid   | no access / access ended        |  —   |         —          |   —   |        —        |
 *
 * (*) documents, PDFs, images and articles. Paid content is always protected (watermark, no copy).
 * The server enforces the same rule: it never returns a file URL for paid content.
 */
export function lessonPolicy(params: {
  courseType: CourseType
  access: AccessInfo | undefined
  kind: LessonKind
  isPreview: boolean
}): LessonPolicy {
  const { courseType, access, kind, isPreview } = params
  if (courseType === 'free') {
    return {
      canOpen: true,
      canDownload: kind !== 'article',
      canPrint: PRINTABLE.includes(kind),
      canSaveToAccount: false,
      isProtected: false,
      lockedReason: null,
    }
  }
  const hasAccess = access?.canView === true
  return {
    canOpen: hasAccess || isPreview,
    canDownload: false,
    canPrint: false,
    canSaveToAccount: hasAccess,
    isProtected: true,
    lockedReason: hasAccess || isPreview ? null : access?.state === 'expired' ? 'renew' : 'buy',
  }
}

/** A saved download opens only while the course access lasts. */
export function downloadState(access: AccessInfo | undefined): DownloadState {
  if (access?.canView) return 'available'
  return access?.state === 'expired' ? 'expired' : 'locked'
}

/** The text drawn over protected content: who is viewing, and when (leaks are traceable). */
export function watermarkText(user: { email: string; phone: string | null }, now: number): string {
  const when = new Date(now).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })
  return [user.email, user.phone, when].filter(Boolean).join(' · ')
}

/** "2.4 MB" */
export function fileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let value = bytes / 1024
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value.toFixed(value < 10 ? 1 : 0)} ${units[unit]}`
}

/**
 * Keys that print, save or show the page source. Blocked on protected content (best effort: the
 * real protection is that the original file never reaches the browser).
 */
export function isBlockedShortcut(event: {
  key: string
  ctrlKey: boolean
  metaKey: boolean
}): boolean {
  if (!(event.ctrlKey || event.metaKey)) return false
  return ['p', 's', 'u'].includes(event.key.toLowerCase())
}
