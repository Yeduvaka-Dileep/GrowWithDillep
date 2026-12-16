/** A government or bank exam on the calendar (admin-managed). Dates are ISO. */
export type Exam = {
  id: string
  name: string
  /** Conducting body, e.g. "Staff Selection Commission". */
  conductingBody: string
  /** Catalogue category (goal) it belongs to, e.g. `cat_govt`. */
  categoryId: string
  applyStartsAt: string
  applyEndsAt: string
  /** First exam day; `null` while "to be announced". */
  examDate: string | null
  officialUrl: string
  /** The course that prepares for it ("Prepare with …"). */
  courseId: string | null
  notes: string
}

/** Where an exam is in its cycle, for badges and sorting. */
export type ExamPhase = 'apply_soon' | 'apply_open' | 'exam_upcoming' | 'done'

/** How the calendar is sorted: by the next date that matters (default), exam day, or name. */
export type ExamSort = 'next' | 'exam_date' | 'name'

/** Exam calendar filters; kept in the URL so a filtered calendar can be shared. */
export type ExamFilters = {
  q: string
  /** Goal (category) ids; empty = every goal. */
  goals: string[]
  /** Only exams in this phase ('' = every phase except finished, unless `finished`). */
  phase: ExamPhase | ''
  /** Conducting body ('' = all). */
  body: string
  /** Exam month as `YYYY-MM` in IST ('' = any). */
  month: string
  finished: boolean
  mine: boolean
  sort: ExamSort
}
