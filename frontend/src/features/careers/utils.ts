import { toIstDateInput } from '@/lib/date'

import type { Exam, ExamFilters, ExamPhase, ExamSort } from './types'

const DAY = 86_400_000
const time = (iso: string) => Date.parse(iso)

export function examPhase(exam: Exam, now: number): ExamPhase {
  if (now < time(exam.applyStartsAt)) return 'apply_soon'
  if (now < time(exam.applyEndsAt)) return 'apply_open'
  if (!exam.examDate || now < time(exam.examDate) + DAY) return 'exam_upcoming'
  return 'done'
}

export const EXAM_PHASE_LABEL: Record<ExamPhase, string> = {
  apply_soon: 'Applications open soon',
  apply_open: 'Applications open',
  exam_upcoming: 'Exam coming up',
  done: 'Exam over',
}

/** Whole days from `now` to `iso`, rounded up (0 = today). */
export function daysLeft(iso: string, now: number): number {
  return Math.max(0, Math.ceil((time(iso) - now) / DAY))
}

/** The next date that matters for this exam, for sorting and reminders. */
export function nextExamDate(exam: Exam, now: number): string | null {
  switch (examPhase(exam, now)) {
    case 'apply_soon':
      return exam.applyStartsAt
    case 'apply_open':
      return exam.applyEndsAt
    case 'exam_upcoming':
      return exam.examDate
    case 'done':
      return null
  }
}

/**
 * Exams for the calendar: optionally only some goals, finished exams last (or hidden), the rest by
 * the next date that matters (closing applications first).
 */
export function sortExams(
  exams: readonly Exam[],
  now: number,
  categoryIds: readonly string[] = [],
): Exam[] {
  const order: Record<ExamPhase, number> = {
    apply_open: 0,
    apply_soon: 1,
    exam_upcoming: 2,
    done: 3,
  }
  return exams
    .filter((e) => categoryIds.length === 0 || categoryIds.includes(e.categoryId))
    .toSorted((a, b) => {
      const pa = examPhase(a, now)
      const pb = examPhase(b, now)
      if (pa !== pb) return order[pa] - order[pb]
      const da = nextExamDate(a, now) ?? a.applyEndsAt
      const db = nextExamDate(b, now) ?? b.applyEndsAt
      return time(da) - time(db)
    })
}

export const DEFAULT_EXAM_FILTERS: ExamFilters = {
  q: '',
  goals: [],
  phase: '',
  body: '',
  month: '',
  finished: false,
  mine: false,
  sort: 'next',
}

export const EXAM_SORT_LABEL: Record<ExamSort, string> = {
  next: 'Next important date',
  exam_date: 'Exam date',
  name: 'Name (A–Z)',
}

/** `YYYY-MM` of the exam day in India time; `null` while the date is "to be announced". */
export function examMonth(exam: Exam): string | null {
  return exam.examDate ? toIstDateInput(exam.examDate).slice(0, 7) : null
}

/** "Mar 2027" for a `YYYY-MM` key. */
export function monthLabel(month: string): string {
  const [year, mon] = month.split('-').map(Number)
  return new Date(Date.UTC(year ?? 1970, (mon ?? 1) - 1, 15)).toLocaleDateString('en-IN', {
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  })
}

/** Distinct exam months, earliest first (the month filter offers only months that have exams). */
export function examMonths(exams: readonly Exam[]): string[] {
  return [...new Set(exams.flatMap((e) => examMonth(e) ?? []))].toSorted()
}

/** Distinct conducting bodies, A–Z. */
export function conductingBodies(exams: readonly Exam[]): string[] {
  return [...new Set(exams.map((e) => e.conductingBody))].toSorted((a, b) => a.localeCompare(b))
}

/**
 * The calendar after search and filters. Finished exams are left out unless asked for (or the
 * "Exam over" phase is picked). `reminded` = the learner's reminder ids for "Only my reminders".
 */
export function filterExams(
  exams: readonly Exam[],
  filters: ExamFilters,
  now: number,
  reminded: readonly string[] = [],
): Exam[] {
  const q = filters.q.trim().toLowerCase()
  const list = sortExams(exams, now, filters.goals).filter((exam) => {
    const phase = examPhase(exam, now)
    if (filters.phase ? phase !== filters.phase : !filters.finished && phase === 'done') {
      return false
    }
    if (filters.body && exam.conductingBody !== filters.body) return false
    if (filters.month && examMonth(exam) !== filters.month) return false
    if (filters.mine && !reminded.includes(exam.id)) return false
    if (q && !`${exam.name} ${exam.conductingBody} ${exam.notes}`.toLowerCase().includes(q)) {
      return false
    }
    return true
  })
  if (filters.sort === 'name') return list.toSorted((a, b) => a.name.localeCompare(b.name))
  if (filters.sort === 'exam_date') {
    // "To be announced" goes last.
    const at = (e: Exam) => (e.examDate ? time(e.examDate) : Number.POSITIVE_INFINITY)
    return list.toSorted((a, b) => at(a) - at(b))
  }
  return list
}
