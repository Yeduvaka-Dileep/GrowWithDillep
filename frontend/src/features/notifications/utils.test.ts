import { describe, expect, it } from 'vitest'

import type { Broadcast, NotificationInput } from './types'
import { broadcastReaches, buildNotifications } from './utils'

const NOW = Date.parse('2026-12-09T06:00:00.000Z')
const day = (n: number) => new Date(NOW + n * 86_400_000).toISOString()

const empty: NotificationInput = {
  userId: 'u1',
  isCustomer: false,
  interests: ['cat_govt'],
  expiring: [],
  exams: [],
  wishlistOffers: [],
  personalOffers: [],
  cart: { count: 0, oldestAddedAt: null },
  broadcasts: [],
}

const broadcast = (
  id: string,
  segment: Partial<Broadcast['segment']>,
  sentAt = day(-1),
): Broadcast => ({
  id,
  title: id,
  body: '',
  link: null,
  segment: { who: 'everyone', interests: [], userIds: [], ...segment },
  sentAt,
  sentBy: 'Admin',
})

const titles = (input: Partial<NotificationInput>) =>
  buildNotifications({ ...empty, ...input }, NOW).map((n) => n.title)

describe('buildNotifications', () => {
  it('warns when access ends within 7 days, not earlier and not after it ended', () => {
    expect(
      titles({
        expiring: [
          { id: 'e1', title: 'SSC CGL', href: '/courses/ssc', expiresAt: day(3) },
          { id: 'e2', title: 'Python', href: '/courses/py', expiresAt: day(20) },
          { id: 'e3', title: 'Old', href: '/courses/old', expiresAt: day(-1) },
        ],
      }),
    ).toEqual(['Your access to SSC CGL ends in 3 days'])
  })

  it('follows a reminded exam through its dates', () => {
    const exam = (patch: object) => ({
      id: 'x',
      name: 'SSC CGL',
      applyStartsAt: day(-10),
      applyEndsAt: day(2),
      examDate: day(60),
      ...patch,
    })
    expect(titles({ exams: [exam({})] })).toEqual(['SSC CGL: last date to apply is in 2 days'])
    expect(titles({ exams: [exam({ applyStartsAt: day(1), applyEndsAt: day(20) })] })).toEqual([
      'SSC CGL: applications open tomorrow',
    ])
    expect(titles({ exams: [exam({ applyEndsAt: day(-5), examDate: day(0.5) })] })).toEqual([
      'SSC CGL is tomorrow',
    ])
    expect(titles({ exams: [exam({ applyEndsAt: day(30) })] })).toEqual([])
  })

  it('reminds about a cart left for a day and personal offers', () => {
    const list = titles({
      cart: { count: 2, oldestAddedAt: day(-2) },
      personalOffers: [{ id: 'c', code: 'COMEBACK15', description: '15% off', endsAt: null }],
    })
    expect(list).toContain('2 courses are waiting in your cart')
    expect(list).toContain('A personal offer for you: COMEBACK15')
    expect(titles({ cart: { count: 1, oldestAddedAt: day(-0.5) } })).toEqual([])
  })

  it('changes the id when the situation changes, so a new alert shows as unread', () => {
    const a = buildNotifications({ ...empty, cart: { count: 1, oldestAddedAt: day(-2) } }, NOW)[0]
    const b = buildNotifications({ ...empty, cart: { count: 2, oldestAddedAt: day(-2) } }, NOW)[0]
    expect(a?.id).not.toBe(b?.id)
  })

  it('sorts newest first', () => {
    const list = titles({
      broadcasts: [broadcast('older', {}, day(-3)), broadcast('newer', {}, day(-1))],
    })
    expect(list).toEqual(['newer', 'older'])
  })
})

describe('broadcastReaches', () => {
  const viewer = { userId: 'u1', isCustomer: false, interests: ['cat_govt'] }
  it('targets goals, customers and named people', () => {
    expect(broadcastReaches(broadcast('a', { interests: ['cat_govt'] }), viewer)).toBe(true)
    expect(broadcastReaches(broadcast('b', { interests: ['cat_tech'] }), viewer)).toBe(false)
    expect(broadcastReaches(broadcast('c', { who: 'customers' }), viewer)).toBe(false)
    expect(broadcastReaches(broadcast('d', { who: 'non_customers' }), viewer)).toBe(true)
    expect(broadcastReaches(broadcast('e', { userIds: ['u2'] }), viewer)).toBe(false)
    expect(broadcastReaches(broadcast('f', { userIds: ['u1'], who: 'customers' }), viewer)).toBe(
      true,
    )
  })
})
