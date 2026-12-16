import { describe, expect, it } from 'vitest'

import type { Entitlement } from './types'
import { calculateNewExpiry, computeAccess, entitlementState } from './utils'

const NOW = Date.parse('2026-12-02T06:30:00.000Z')
const day = (offset: number) => new Date(NOW + offset * 86_400_000).toISOString()

const entitlement = (overrides: Partial<Entitlement> = {}): Entitlement => ({
  id: 'ent_1',
  userId: 'u1',
  resource: { id: 'crs_a', type: 'course', title: 'A', slug: 'a', path: '/sec/crs_a/' },
  status: 'active',
  source: 'purchase',
  productName: 'A — 90 days',
  startsAt: day(-10),
  expiresAt: day(80),
  orderId: 'ord_1',
  ...overrides,
})

const paidCourse = { path: '/sec/crs_a/', visibility: 'paid' as const }
const viewer = { userId: 'u1', isAdmin: false }

describe('computeAccess', () => {
  it('lets anyone view public content and previews', () => {
    expect(
      computeAccess({
        target: { ...paidCourse, visibility: 'public' },
        viewer: null,
        entitlements: [],
        now: NOW,
      }).state,
    ).toBe('public')
    expect(
      computeAccess({
        target: { ...paidCourse, isPreview: true },
        viewer: null,
        entitlements: [],
        now: NOW,
      }).canView,
    ).toBe(true)
  })

  it('asks visitors to log in for members and paid content', () => {
    const result = computeAccess({ target: paidCourse, viewer: null, entitlements: [], now: NOW })
    expect(result).toEqual({ state: 'login_required', canView: false })
  })

  it('lets admins view everything, including hidden content', () => {
    const admin = { userId: 'a', isAdmin: true }
    expect(
      computeAccess({
        target: { ...paidCourse, visibility: 'hidden' },
        viewer: admin,
        entitlements: [],
        now: NOW,
      }).canView,
    ).toBe(true)
    expect(
      computeAccess({
        target: { ...paidCourse, visibility: 'hidden' },
        viewer,
        entitlements: [],
        now: NOW,
      }).state,
    ).toBe('hidden')
  })

  it('grants paid content with an active entitlement on the resource', () => {
    const result = computeAccess({
      target: paidCourse,
      viewer,
      entitlements: [entitlement()],
      now: NOW,
    })
    expect(result).toMatchObject({ state: 'owned', canView: true, daysLeft: 80 })
  })

  it('grants access through an entitlement on an ancestor (section pass)', () => {
    const pass = entitlement({
      resource: { id: 'sec', type: 'section', title: 'S', slug: 's', path: '/sec/' },
    })
    expect(
      computeAccess({ target: paidCourse, viewer, entitlements: [pass], now: NOW }).canView,
    ).toBe(true)
  })

  it('ignores other users’ entitlements and sibling resources', () => {
    const other = entitlement({ userId: 'u2' })
    const sibling = entitlement({
      resource: { id: 'crs_b', type: 'course', title: 'B', slug: 'b', path: '/sec/crs_b/' },
    })
    expect(
      computeAccess({ target: paidCourse, viewer, entitlements: [other, sibling], now: NOW }).state,
    ).toBe('locked')
  })

  it('flags access ending within 7 days as expiring', () => {
    const result = computeAccess({
      target: paidCourse,
      viewer,
      entitlements: [entitlement({ expiresAt: day(3) })],
      now: NOW,
    })
    expect(result).toMatchObject({ state: 'expiring', canView: true, daysLeft: 3 })
  })

  it('locks content at the exact moment of expiry', () => {
    const ent = entitlement({ expiresAt: new Date(NOW).toISOString() })
    expect(
      computeAccess({ target: paidCourse, viewer, entitlements: [ent], now: NOW }),
    ).toMatchObject({ state: 'expired', canView: false })
  })

  it('treats revoked and not-yet-started entitlements as no access', () => {
    const revoked = entitlement({ status: 'revoked' })
    const future = entitlement({ startsAt: day(1) })
    expect(
      computeAccess({ target: paidCourse, viewer, entitlements: [revoked, future], now: NOW })
        .state,
    ).toBe('locked')
  })

  it('uses the latest expiry when several entitlements cover the resource', () => {
    const short = entitlement({ id: 'e1', expiresAt: day(5) })
    const long = entitlement({ id: 'e2', expiresAt: day(200) })
    expect(
      computeAccess({ target: paidCourse, viewer, entitlements: [short, long], now: NOW })
        .expiresAt,
    ).toBe(day(200))
  })
})

describe('calculateNewExpiry', () => {
  it('starts from now for a first purchase', () => {
    expect(calculateNewExpiry({ validityDays: 90, now: NOW })).toBe(day(90))
  })

  it('adds to the current expiry when renewing early (no lost days)', () => {
    expect(calculateNewExpiry({ currentExpiresAt: day(10), validityDays: 90, now: NOW })).toBe(
      day(100),
    )
  })

  it('starts from now when renewing after expiry', () => {
    expect(calculateNewExpiry({ currentExpiresAt: day(-30), validityDays: 30, now: NOW })).toBe(
      day(30),
    )
  })

  it('uses a fixed end date when the price has one, never shortening access', () => {
    expect(calculateNewExpiry({ validityDays: null, fixedEndsAt: day(100), now: NOW })).toBe(
      day(100),
    )
    expect(
      calculateNewExpiry({
        currentExpiresAt: day(150),
        validityDays: null,
        fixedEndsAt: day(100),
        now: NOW,
      }),
    ).toBe(day(150))
  })
})

describe('entitlementState', () => {
  it('derives the display state from the dates', () => {
    expect(entitlementState(entitlement(), NOW)).toBe('active')
    expect(entitlementState(entitlement({ expiresAt: day(2) }), NOW)).toBe('expiring')
    expect(entitlementState(entitlement({ expiresAt: day(-1) }), NOW)).toBe('expired')
    expect(entitlementState(entitlement({ status: 'revoked' }), NOW)).toBe('revoked')
    expect(entitlementState(entitlement({ startsAt: day(2) }), NOW)).toBe('scheduled')
  })
})
