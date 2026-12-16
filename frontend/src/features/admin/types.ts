import type { Account, AdminRole } from '@/features/auth'
import type { LessonKind } from '@/features/catalog'

/** Uploaded file types. Every lesson kind except `article` is one of these. */
export type MediaKind = Exclude<LessonKind, 'article'>

/** Upload pipeline (ARCHITECTURE §8.1): uploading → processing (transcode / page images) → ready. */
export type MediaStatus = 'uploading' | 'processing' | 'ready' | 'failed'

/** An uploaded file, as the course editor would return it. The bytes stay in storage. */
export type MediaAsset = {
  id: string
  name: string
  kind: MediaKind
  mimeType: string
  sizeBytes: number
  status: MediaStatus
  /** Upload progress, 0–100. */
  progress: number
  /** Public pictures only: `/api/v1/media/:id/preview`. */
  previewUrl: string | null
  uploadedBy: string
  createdAt: string
}

export type AuditAction =
  | 'content.created'
  | 'content.updated'
  | 'content.status'
  | 'content.deleted'
  | 'media.uploaded'
  | 'prompt.saved'
  | 'prompt.deleted'
  | 'prompt.category'
  | 'offer.saved'
  | 'offer.deleted'
  | 'user.restricted'
  | 'user.unrestricted'
  | 'staff.role_changed'
  | 'access.granted'
  | 'access.extended'
  | 'access.revoked'
  | 'access.restored'
  | 'access.reminded'
  | 'access.bulk'
  | 'user.bulk_restricted'
  | 'batch.saved'
  | 'batch.deleted'
  | 'order.refunded'
  | 'site.updated'
  | 'careers.updated'
  | 'review.moderated'
  | 'review.promoted'
  | 'notification.sent'
  | 'notification.deleted'

/** One line of the admin activity log (ARCHITECTURE §12: every admin action is recorded). */
export type AuditEntry = {
  id: string
  at: string
  actorId: string
  actorName: string
  actorRole: AdminRole | null
  action: AuditAction
  summary: string
  /** Records the line is about (e.g. the entitlements a reminder was sent for). */
  targetIds?: string[]
}

/** A user in the admin list, with access counts. */
export type AdminUserRow = Account & {
  /** Entitlements that currently allow viewing. */
  activeAccess: number
  totalAccess: number
}

/** Users list filter (kept in the URL). */
export type UserFilter = 'all' | 'customers' | 'members' | 'staff' | 'restricted'

/** A saved group of users (a coaching batch, a scholarship group) for bulk access. */
export type UserBatch = {
  id: string
  name: string
  userIds: string[]
  createdBy: string
  createdAt: string
}

/** What a bulk action did, user by user. */
export type BulkResult = {
  done: string[]
  skipped: { name: string; reason: string }[]
}
