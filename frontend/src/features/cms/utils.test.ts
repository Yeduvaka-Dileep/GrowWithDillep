import { describe, expect, it } from 'vitest'

import { MOCK_HOMEPAGE } from '@/test/fixtures/mockHomepage'
import type { HomeSection, SiteViewer } from './types'
import {
  duplicateSection,
  isScheduledNow,
  matchesAudience,
  newSection,
  sectionsFor,
  timeLeft,
} from './utils'

const NOW = Date.parse('2026-12-09T10:00:00.000Z')
const visitor: SiteViewer = { isGuest: true, isCustomer: false, interests: [] }
const govtAspirant: SiteViewer = { isGuest: false, isCustomer: true, interests: ['cat_govt'] }
const ids = (sections: HomeSection[]) => sections.map((s) => s.id)

describe('matchesAudience', () => {
  it('checks who the viewer is and their goals', () => {
    expect(matchesAudience({ who: 'guests', interests: [] }, visitor)).toBe(true)
    expect(matchesAudience({ who: 'customers', interests: [] }, visitor)).toBe(false)
    expect(matchesAudience({ who: 'everyone', interests: ['cat_govt'] }, visitor)).toBe(false)
    expect(
      matchesAudience({ who: 'members', interests: ['cat_tech', 'cat_govt'] }, govtAspirant),
    ).toBe(true)
  })
})

describe('isScheduledNow', () => {
  it('includes the start and excludes the end', () => {
    expect(isScheduledNow({ startsAt: '2026-12-09T10:00:00.000Z', endsAt: null }, NOW)).toBe(true)
    expect(isScheduledNow({ startsAt: null, endsAt: '2026-12-09T10:00:00.000Z' }, NOW)).toBe(false)
    expect(isScheduledNow({ startsAt: '2026-12-10T00:00:00.000Z', endsAt: null }, NOW)).toBe(false)
  })
})

describe('sectionsFor (homepage personalisation)', () => {
  it('shows visitors the general hero, the goal picker and the sign-up band', () => {
    const shown = ids(sectionsFor(MOCK_HOMEPAGE, visitor, NOW))
    expect(shown[0]).toBe('home_hero')
    expect(shown).toContain('home_goals')
    expect(shown).not.toContain('home_recommended')
    expect(shown).toContain('home_cta')
  })

  it('shows government-exam aspirants their own hero first, picked courses and no goal picker', () => {
    const shown = sectionsFor(MOCK_HOMEPAGE, govtAspirant, NOW)
    expect(shown[0]?.id).toBe('home_hero_govt')
    expect(shown.filter((s) => s.type === 'hero')).toHaveLength(1)
    expect(ids(shown)).toContain('home_recommended')
    expect(ids(shown)).not.toContain('home_goals')
    expect(ids(shown)).not.toContain('home_cta')
  })

  it('keeps only the carousel slides meant for the viewer', () => {
    const slidesFor = (viewer: SiteViewer) => {
      const carousel = sectionsFor(MOCK_HOMEPAGE, viewer, NOW).find(
        (s) => s.type === 'promo_carousel',
      )
      return carousel?.type === 'promo_carousel' ? carousel.slides.map((s) => s.id) : []
    }
    expect(slidesFor(visitor)).not.toContain('slide_banking')
    expect(slidesFor({ ...visitor, interests: ['cat_banking'] })).toContain('slide_banking')
  })

  it('drops hidden, expired and future blocks, and carousels with no slides left', () => {
    const hero = { ...newSection('hero'), id: 'h' }
    const sections: HomeSection[] = [
      { ...hero, visible: false },
      { ...newSection('faq'), id: 'old', endsAt: '2026-12-01T00:00:00.000Z' },
      { ...newSection('faq'), id: 'soon', startsAt: '2027-01-01T00:00:00.000Z' },
      {
        ...newSection('promo_carousel'),
        id: 'promo',
        type: 'promo_carousel',
        heading: 'Offers',
        autoplaySec: 0,
        slides: [],
      },
      { ...newSection('cta'), id: 'cta' },
    ]
    expect(ids(sectionsFor(sections, visitor, NOW))).toEqual(['cta'])
  })
})

describe('helpers', () => {
  it('counts down to an end date', () => {
    expect(timeLeft('2026-12-11T13:30:00.000Z', NOW)).toEqual({ days: 2, hours: 3, minutes: 30 })
    expect(timeLeft('2026-12-09T09:00:00.000Z', NOW)).toBeNull()
  })

  it('duplicates a block with new ids for it and its slides', () => {
    const original = MOCK_HOMEPAGE.find((s) => s.type === 'promo_carousel')!
    const copy = duplicateSection(original)
    expect(copy.id).not.toBe(original.id)
    if (copy.type !== 'promo_carousel' || original.type !== 'promo_carousel')
      throw new Error('type')
    expect(copy.slides.map((s) => s.id)).not.toEqual(original.slides.map((s) => s.id))
    expect(copy.heading).toBe(original.heading)
  })
})
