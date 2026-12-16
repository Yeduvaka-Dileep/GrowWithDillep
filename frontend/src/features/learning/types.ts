/**
 * A lesson a learner saved to **their account** ("Save to my account") from a paid course. Nothing
 * is written to the device: the saved copy opens only inside the site, in the protected viewer,
 * and only while the learner's access to the course lasts.
 */
export type SavedDownload = {
  id: string
  userId: string
  courseId: string
  lessonId: string
  savedAt: string
}

/** What the viewer may do with one lesson (decided by `lessonPolicy`). */
export type LessonPolicy = {
  /** The lesson can be opened in the viewer. */
  canOpen: boolean
  /** Free courses: save the original file to the device. */
  canDownload: boolean
  /** Free courses: print documents, PDFs, images and articles. */
  canPrint: boolean
  /** Paid courses with access: keep the lesson in the account's downloads (in-app only). */
  canSaveToAccount: boolean
  /** Paid content: watermark, no download, no print, no copy, no right-click. */
  isProtected: boolean
  /** Why it cannot be opened, for the locked state. */
  lockedReason: 'buy' | 'renew' | null
}

/** A saved download with what the downloads page needs to show it. */
export type DownloadState = 'available' | 'expired' | 'locked'
