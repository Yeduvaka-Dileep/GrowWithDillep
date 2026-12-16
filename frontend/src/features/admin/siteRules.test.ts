import { describe, expect, it } from 'vitest'

import { newSection, newSlide, type HomeSection } from '@/features/cms'
import { MOCK_HOMEPAGE } from '@/test/fixtures/mockHomepage'
import { MOCK_SITE_CONFIG } from '@/test/fixtures/mockSiteConfig'

import {
  chatProblem,
  footerProblem,
  homepageProblem,
  isImageUrl,
  isLinkTarget,
  legalPageProblem,
  popupProblem,
  seoProblem,
} from './siteRules'

describe('links and images', () => {
  it('accepts site paths and https addresses only', () => {
    expect(isLinkTarget('/courses?category=cat_govt')).toBe(true)
    expect(isLinkTarget('/courses/ssc#plans')).toBe(true)
    expect(isLinkTarget('https://t.me/x')).toBe(true)
    expect(isLinkTarget('javascript:alert(1)')).toBe(false)
    expect(isLinkTarget('http://insecure.in')).toBe(false)
    expect(isImageUrl('blob:http://localhost/abc')).toBe(true)
    expect(isImageUrl('data:image/png;base64,xx')).toBe(false)
  })
})

describe('social profiles and chat', () => {
  it('allows ten social profiles, not eleven', () => {
    const social = (count: number) =>
      Array.from({ length: count }, () => ({ platform: 'x' as const, url: 'https://x.com/a' }))
    const footer = MOCK_SITE_CONFIG.footer
    expect(footerProblem({ ...footer, social: social(10) })).toBeNull()
    expect(footerProblem({ ...footer, social: social(11) })).toMatch(/10/)
  })

  it('needs a number and complete quick questions while the chat is on', () => {
    const chat = {
      enabled: true,
      number: '',
      title: 'Chat',
      greeting: '',
      message: '',
      replies: [{ id: 'r1', question: 'Why?', answer: '' }],
    }
    expect(chatProblem(chat, '')).toMatch(/Enter a WhatsApp number/)
    expect(chatProblem(chat, '9845000000')).toMatch(/^Quick question 1/)
    expect(chatProblem({ ...chat, replies: [] }, '9845000000')).toBeNull()
    expect(chatProblem({ ...chat, enabled: false }, '')).toBeNull()
  })
})

describe('homepageProblem', () => {
  it('accepts the demo homepage', () => {
    expect(homepageProblem(MOCK_HOMEPAGE)).toBeNull()
  })

  it('needs at least one visible block', () => {
    expect(homepageProblem(MOCK_HOMEPAGE.map((s) => ({ ...s, visible: false })))).toBe(
      'Show at least one section on the homepage.',
    )
  })

  it('names the block and the field that needs fixing', () => {
    const noHeading = [{ ...newSection('faq'), heading: ' ' }]
    expect(homepageProblem(noHeading)).toBe('Block 1: write a heading.')

    const badDates: HomeSection[] = [
      {
        ...newSection('cta'),
        startsAt: '2026-12-10T00:00:00.000Z',
        endsAt: '2026-12-01T00:00:00.000Z',
      },
    ]
    expect(homepageProblem(badDates)).toBe('Block 1: the end date must be after the start date.')

    const promo = newSection('promo_carousel')
    if (promo.type !== 'promo_carousel') throw new Error('type')
    const countdown = [{ ...promo, slides: [{ ...newSlide(), showCountdown: true }] }]
    expect(homepageProblem(countdown)).toBe('Block 1, slide 1: a countdown needs an end date.')

    const badImage = [{ ...newSection('image_banner'), image: { url: 'ftp://x', alt: '' } }]
    expect(homepageProblem(badImage)).toMatch(/^Block 1: choose an image/)
  })
})

describe('other settings', () => {
  it('checks the footer contact details', () => {
    expect(footerProblem(MOCK_SITE_CONFIG.footer)).toBeNull()
    expect(footerProblem({ ...MOCK_SITE_CONFIG.footer, contactEmail: 'nope' })).toBe(
      'Enter a valid contact email.',
    )
    expect(
      footerProblem({ ...MOCK_SITE_CONFIG.footer, social: [{ platform: 'x', url: 'x.com/a' }] }),
    ).toBe('Social link 1: use a full https:// address.')
  })

  it('checks search title length, pop-up codes and legal pages', () => {
    expect(seoProblem(MOCK_SITE_CONFIG.seo)).toBeNull()
    expect(seoProblem({ ...MOCK_SITE_CONFIG.seo, title: 'Short' })).toMatch(/10 to 70/)
    expect(popupProblem(MOCK_SITE_CONFIG.popup)).toBeNull()
    expect(popupProblem({ ...MOCK_SITE_CONFIG.popup, couponCode: 'wel-20' })).toMatch(
      /capital letters/,
    )
    expect(popupProblem({ ...MOCK_SITE_CONFIG.popup, enabled: false, heading: '' })).toBeNull()
    expect(legalPageProblem({ slug: 'terms', title: 'Terms', updatedAt: '', sections: [] })).toBe(
      'Add at least one section.',
    )
  })
})
