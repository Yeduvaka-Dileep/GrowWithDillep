export type ReviewStatus = 'pending' | 'approved' | 'rejected'

/** A learner's review of a course they bought. Shown publicly once staff approve it. */
export type Review = {
  id: string
  courseId: string
  courseTitle: string
  userId: string
  userName: string
  /** 1–5 stars. */
  rating: number
  text: string
  status: ReviewStatus
  createdAt: string
  /** A staff answer shown under the review. */
  reply: string | null
  moderatedBy: string | null
  /** Copied to the homepage testimonials. */
  promoted: boolean
}

export type ReviewInput = { courseId: string; courseTitle: string; rating: number; text: string }

export type ReviewSummary = {
  average: number
  count: number
  /** How many reviews have 5, 4, 3, 2 and 1 stars (index 0 = 5 stars). */
  byStars: [number, number, number, number, number]
}
