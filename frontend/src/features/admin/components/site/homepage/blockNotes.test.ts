import { describe, expect, it } from 'vitest'

import { newSection, type HomeSection } from '@/features/cms'

import { hiddenFromNote, scheduleChip } from './blockNotes'

const NOW = Date.parse('2026-12-16T10:00:00Z')
const CATEGORIES = [{ id: 'cat_govt', name: 'Government Exams' }]
const hero = (heading: string, interests: string[] = []): HomeSection =>
  ({
    ...newSection('hero'),
    heading,
    visible: true,
    audience: { who: 'everyone', interests },
  }) as HomeSection

describe('hiddenFromNote', () => {
  it('explains that a hero higher up is shown instead', () => {
    const goal = [hero('Crack SSC', ['cat_govt']), hero('Learn')]
    expect(hiddenFromNote(goal, 1, CATEGORIES, NOW)).toBe(
      'Learners preparing for Government Exams see “Crack SSC” above instead of this one.',
    )
    const all = [hero('First'), hero('Second')]
    expect(hiddenFromNote(all, 1, CATEGORIES, NOW)).toMatch(/^Nobody sees this/)
    expect(hiddenFromNote(all, 0, CATEGORIES, NOW)).toBeNull()
  })
})

describe('scheduleChip', () => {
  it('says when a block starts or ended', () => {
    expect(scheduleChip(hero('x'), NOW)).toBeNull()
    expect(scheduleChip({ ...hero('x'), startsAt: '2026-12-20T06:00:00Z' }, NOW)).toMatch(/^Starts/)
    expect(scheduleChip({ ...hero('x'), endsAt: '2026-12-01T06:00:00Z' }, NOW)).toMatch(/^Ended/)
  })
})
