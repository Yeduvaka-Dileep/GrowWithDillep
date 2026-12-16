import { describe, expect, it } from 'vitest'

import { selectAccounts } from '@/features/auth'
import { login } from '@/features/auth/store/authSlice'
import { selectExams } from '@/features/careers/store/careersSlice'
import { selectCarts } from '@/features/cart'
import { selectProducts } from '@/features/catalog'
import { selectCoupons } from '@/features/checkout'
import { selectSiteConfig } from '@/features/cms'
import { buildNotifications, selectAllBroadcasts } from '@/features/notifications'
import { selectReviews } from '@/features/reviews'
import { makeStore } from '@/store'

import { abandonedCarts, segmentReach } from './engagement'
import { broadcastProblem, cartOfferProblem, examProblem } from './engagementRules'
import {
  moderateReview,
  promoteReview,
  saveExam,
  sendBroadcast,
  sendCartOffer,
} from './store/commands/engagementCommands'
import { loadServerData, withTestApi } from '@/test/api'

withTestApi()

async function storeAs(email: string, password = 'Admin@1234') {
  const store = makeStore()
  await store.dispatch(login({ email, password }))
  return store
}

describe('engagement rules', () => {
  it('checks exams, messages and cart offers', async () => {
    const store = makeStore()
    await loadServerData(store)
    const exam = selectExams(store.getState())[0]!
    expect(examProblem(exam)).toBeNull()
    expect(examProblem({ ...exam, applyEndsAt: exam.applyStartsAt })).toBe(
      'Applications must close after they open.',
    )
    expect(examProblem({ ...exam, officialUrl: 'ssc.gov.in' })).toMatch(/https/)
    const segment = { who: 'everyone' as const, interests: [], userIds: [] }
    expect(broadcastProblem({ title: 'Hi', body: '', link: null, segment })).toMatch(/5 to 80/)
    expect(
      broadcastProblem({ title: 'Free mock test', body: '', link: 'javascript:x', segment }),
    ).toMatch(/site path/)
    expect(cartOfferProblem({ percent: 50, days: 3, productIds: ['p'] })).toBe(
      'Offer 5% to 30% off.',
    )
  })
})

describe('abandoned carts', () => {
  it('lists learners whose carts waited long enough, most valuable first', async () => {
    const store = await storeAs('coadmin@demo.in')
    const state = store.getState()
    const rows = (hours: number) =>
      abandonedCarts(
        selectCarts(state),
        selectAccounts(state),
        selectProducts(state),
        selectCoupons(state),
        Date.now(),
        hours,
      )
    expect(rows(24 * 2).map((r) => r.userId)).toEqual(
      expect.arrayContaining(['usr_member', 'usr_1001']),
    )
    expect(rows(24 * 2).map((r) => r.userId)).not.toContain('usr_1004')
    expect(rows(1).map((r) => r.userId)).toContain('usr_1004')
    const sneha = rows(24).find((r) => r.userId === 'usr_1001')
    expect(sneha?.lines).toHaveLength(2)
    expect(sneha?.offerSent).toBe(false)
  })

  it('sends a personal offer that shows in the learner bell and at checkout', async () => {
    const store = await storeAs('coadmin@demo.in')
    const result = await store.dispatch(
      sendCartOffer({
        userId: 'usr_1001',
        userName: 'Sneha Iyer',
        percent: 15,
        days: 3,
        productIds: ['prd_reasoning'],
      }),
    )
    expect(result.meta.requestStatus).toBe('fulfilled')
    const coupon = selectCoupons(store.getState()).find(
      (c) => c.userIds.includes('usr_1001') && c.value === 15,
    )
    expect(coupon).toMatchObject({ value: 15, maxRedemptions: 1, showAtCheckout: true })
    const message = selectAllBroadcasts(store.getState())[0]
    expect(message?.segment.userIds).toEqual(['usr_1001'])
    const bell = buildNotifications(
      {
        userId: 'usr_1001',
        isCustomer: true,
        interests: [],
        expiring: [],
        exams: [],
        wishlistOffers: [],
        personalOffers: [],
        cart: { count: 0, oldestAddedAt: null },
        broadcasts: selectAllBroadcasts(store.getState()),
      },
      Date.now(),
    )
    expect(bell.map((n) => n.title)).toContain('15% off the courses in your cart')
  })
})

describe('messages and reviews', () => {
  it('estimates the reach of a goal-targeted message and sends it', async () => {
    const store = await storeAs('admin@demo.in')
    const state = store.getState()
    const govt = { who: 'everyone' as const, interests: ['cat_govt'], userIds: [] }
    const reach = segmentReach(govt, selectAccounts(state), [], Date.now())
    expect(reach).toBeGreaterThan(0)
    expect(reach).toBeLessThan(selectAccounts(state).length)
    await store.dispatch(
      sendBroadcast({ title: 'Free SSC mock on Sunday', body: '', link: '/exams', segment: govt }),
    )
    expect(selectAllBroadcasts(store.getState())[0]?.title).toBe('Free SSC mock on Sunday')
  })

  it('publishes a review and copies it to the homepage testimonials once', async () => {
    const store = await storeAs('coadmin@demo.in')
    expect((await store.dispatch(promoteReview({ id: 'rev_3' }))).payload).toBe(
      'Approve the review first.',
    )
    await store.dispatch(moderateReview({ id: 'rev_3', status: 'approved' }))
    await store.dispatch(promoteReview({ id: 'rev_3' }))
    const block = selectSiteConfig(store.getState()).homepage.find((s) => s.type === 'testimonials')
    expect(block?.type === 'testimonials' && block.items[0]).toMatchObject({
      name: 'Arjun N.',
      rating: 5,
    })
    expect(selectReviews(store.getState()).find((r) => r.id === 'rev_3')?.promoted).toBe(true)
    expect((await store.dispatch(promoteReview({ id: 'rev_3' }))).payload).toBe(
      'This review is already on the homepage.',
    )
  })

  it('keeps learners out of engagement commands', async () => {
    const learner = await storeAs('student@demo.in', 'Demo@1234')
    const exam = selectExams(learner.getState())[0]!
    expect((await learner.dispatch(saveExam({ exam }))).payload).toBe(
      'You do not have permission to do this.',
    )
    expect(
      (await learner.dispatch(moderateReview({ id: 'rev_3', status: 'approved' }))).payload,
    ).toBe('You do not have permission to do this.')
  })
})
