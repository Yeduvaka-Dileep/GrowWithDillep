import { describe, expect, it } from 'vitest'

import type { Exam, ExamFilters } from './types'
import {
  conductingBodies,
  DEFAULT_EXAM_FILTERS,
  examMonths,
  examPhase,
  filterExams,
  nextExamDate,
  sortExams,
} from './utils'

const NOW = Date.parse('2026-12-09T06:00:00.000Z')
const day = (n: number) => new Date(NOW + n * 86_400_000).toISOString()

const exam = (id: string, patch: Partial<Exam>): Exam => ({
  id,
  name: id,
  conductingBody: 'Board',
  categoryId: 'cat_govt',
  applyStartsAt: day(-10),
  applyEndsAt: day(5),
  examDate: day(60),
  officialUrl: 'https://example.gov.in',
  courseId: null,
  notes: '',
  ...patch,
})

describe('exam calendar', () => {
  it('knows where an exam is in its cycle', () => {
    expect(examPhase(exam('a', { applyStartsAt: day(2) }), NOW)).toBe('apply_soon')
    expect(examPhase(exam('b', {}), NOW)).toBe('apply_open')
    expect(examPhase(exam('c', { applyEndsAt: day(-1) }), NOW)).toBe('exam_upcoming')
    expect(examPhase(exam('d', { applyEndsAt: day(-30), examDate: null }), NOW)).toBe(
      'exam_upcoming',
    )
    expect(examPhase(exam('e', { applyEndsAt: day(-30), examDate: day(-2) }), NOW)).toBe('done')
    expect(nextExamDate(exam('b', {}), NOW)).toBe(day(5))
  })

  it('lists open applications first (closing soonest), then upcoming, finished last, for chosen goals', () => {
    const exams = [
      exam('finished', { applyEndsAt: day(-30), examDate: day(-2) }),
      exam('opens_later', { applyStartsAt: day(3), applyEndsAt: day(20) }),
      exam('closes_late', { applyEndsAt: day(15) }),
      exam('closes_soon', { applyEndsAt: day(2) }),
      exam('bank', { categoryId: 'cat_banking' }),
    ]
    expect(sortExams(exams, NOW, ['cat_govt']).map((e) => e.id)).toEqual([
      'closes_soon',
      'closes_late',
      'opens_later',
      'finished',
    ])
    expect(sortExams(exams, NOW)).toHaveLength(5)
  })
})

describe('exam calendar filters', () => {
  const exams = [
    exam('ssc', {
      name: 'SSC CGL',
      conductingBody: 'Staff Selection Commission',
      examDate: day(40),
    }),
    exam('ibps', {
      name: 'IBPS PO',
      conductingBody: 'IBPS',
      categoryId: 'cat_banking',
      applyStartsAt: day(3),
      applyEndsAt: day(20),
      examDate: day(70),
    }),
    exam('upsc', { name: 'UPSC Prelims', notes: 'Civil services', examDate: null }),
    exam('done', { name: 'Old exam', applyEndsAt: day(-40), examDate: day(-5) }),
  ]
  const ids = (patch: Partial<ExamFilters>, reminded: string[] = []) =>
    filterExams(exams, { ...DEFAULT_EXAM_FILTERS, ...patch }, NOW, reminded).map((e) => e.id)

  it('hides finished exams unless asked, and searches name, board and notes', () => {
    expect(ids({})).not.toContain('done')
    expect(ids({ finished: true })).toContain('done')
    expect(ids({ q: 'selection' })).toEqual(['ssc'])
    expect(ids({ q: 'civil' })).toEqual(['upsc'])
  })

  it('filters by stage, board, month, goals and reminders', () => {
    expect(ids({ phase: 'apply_soon' })).toEqual(['ibps'])
    expect(ids({ phase: 'done' })).toEqual(['done'])
    expect(ids({ body: 'IBPS' })).toEqual(['ibps'])
    const [first] = examMonths(exams)
    expect(first).toMatch(/^\d{4}-\d{2}$/)
    expect(ids({ month: first ?? '', finished: true }).length).toBeGreaterThan(0)
    expect(ids({ goals: ['cat_banking'] })).toEqual(['ibps'])
    expect(ids({ mine: true }, ['upsc'])).toEqual(['upsc'])
  })

  it('sorts by exam date (to be announced last) or by name, and lists boards A–Z', () => {
    expect(ids({ sort: 'exam_date' })).toEqual(['ssc', 'ibps', 'upsc'])
    expect(ids({ sort: 'name' })).toEqual(['ibps', 'ssc', 'upsc'])
    expect(conductingBodies(exams)).toEqual(['Board', 'IBPS', 'Staff Selection Commission'])
  })
})
