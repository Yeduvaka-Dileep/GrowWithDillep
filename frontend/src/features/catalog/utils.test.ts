import { describe, expect, it } from 'vitest'

import { MOCK_COURSES } from '@/test/fixtures/mockCourses'
import {
  courseType,
  DEFAULT_FILTERS,
  DEFAULT_FREE_FILTERS,
  filterCourses,
  filterFreeCourses,
  recommendCourses,
  resourceCounts,
} from './utils'

const titles = (courses: { title: string }[]) => courses.map((c) => c.title)

describe('recommendations', () => {
  it('puts the viewer’s goal categories first, then the most popular', () => {
    const result = recommendCourses(MOCK_COURSES, {
      interests: ['cat_banking'],
      isOwned: () => false,
      limit: 3,
    })
    expect(result[0]?.categoryId).toBe('cat_banking')
    expect(result).toHaveLength(3)
  })

  it('leaves out owned courses, drafts and hidden ones', () => {
    const result = recommendCourses(MOCK_COURSES, {
      interests: ['cat_govt'],
      isOwned: (c) => c.id === 'crs_ssc_cgl',
      limit: 10,
      onlyGoals: true,
    })
    expect(result.every((c) => c.categoryId === 'cat_govt')).toBe(true)
    expect(titles(result)).not.toContain('SSC CGL 2027 — Complete Course')
    expect(titles(result).some((t) => t.includes('UPSC'))).toBe(false)
  })

  it('falls back to the most popular courses (free or paid) without goals', () => {
    const result = recommendCourses(MOCK_COURSES, { interests: [], isOwned: () => false, limit: 2 })
    const popular = MOCK_COURSES.filter((c) => c.status === 'published').toSorted(
      (a, b) => b.learnersCount - a.learnersCount,
    )
    expect(titles(result)).toEqual(titles(popular.slice(0, 2)))
  })

  it('sorts the course list by goal when sorting "Recommended for you"', () => {
    const result = filterCourses(MOCK_COURSES, DEFAULT_FILTERS, () => 0, ['cat_tech'])
    expect(result[0]?.categoryId).toBe('cat_tech')
  })
})

describe('free and paid courses', () => {
  it('lists only paid courses on the courses page', () => {
    const result = filterCourses(MOCK_COURSES, DEFAULT_FILTERS, () => 0)
    expect(result.length).toBeGreaterThan(0)
    expect(result.every((c) => courseType(c) === 'paid')).toBe(true)
  })

  it('searches free courses by title and lesson, and filters by resource type and category', () => {
    const free = (patch: Partial<typeof DEFAULT_FREE_FILTERS>) =>
      titles(filterFreeCourses(MOCK_COURSES, { ...DEFAULT_FREE_FILTERS, ...patch }))
    expect(free({}).length).toBeGreaterThanOrEqual(3)
    expect(free({}).every((t) => !t.includes('SSC CGL 2027'))).toBe(true)
    expect(free({ q: 'resume template' })).toEqual(['Interview Basics'])
    expect(free({ format: 'audio' })).toEqual(
      expect.arrayContaining(['Interview Basics', 'Current Affairs — Monthly Digest']),
    )
    expect(free({ format: 'file', category: 'cat_tech' })).toEqual(['Computer Basics for Exams'])
    expect(free({ sort: 'title' })[0]).toBe('Computer Basics for Exams')
  })

  it('counts resources by kind', () => {
    const course = MOCK_COURSES.find((c) => c.id === 'crs_interview_basics')
    expect(course && resourceCounts(course)).toEqual({ video: 1, document: 1, pdf: 1, audio: 1 })
  })
})
