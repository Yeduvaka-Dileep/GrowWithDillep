import { describe, expect, it } from 'vitest'

import { selectRenewableEntitlement } from '@/features/library'
import { makeStore } from '@/store'
import { signIn, withTestApi } from '@/test/api'

import { payForCart, selectOrders } from './checkoutSlice'
import { selectCoupons } from './couponsSlice'

async function studentStore() {
  const store = makeStore()
  await signIn(store, 'student')
  return store
}

describe('payForCart (one payment, several courses)', () => {
  withTestApi({ each: true })

  it('creates one paid order per plan, sharing the payment, and unlocks each course', async () => {
    const store = await studentStore()
    const result = await store.dispatch(
      payForCart({ priceIds: ['prc_py_90', 'prc_eng_90'], couponCode: 'WELCOME20' }),
    )
    expect(payForCart.fulfilled.match(result)).toBe(true)
    const orders = selectOrders(store.getState()).slice(0, 2)
    expect(orders.every((o) => o.status === 'paid')).toBe(true)
    expect(new Set(orders.map((o) => o.groupId)).size).toBe(1)
    expect(orders[0]?.groupId).toMatch(/^grp_/)
    expect(orders[0]?.paymentRef).toBe(orders[1]?.paymentRef)
    // 20% off each plan: ₹1,299 → ₹1,039.20 and ₹699 → ₹559.20.
    expect(orders.map((o) => o.amountPaise).sort((a, b) => a - b)).toEqual([55_920, 103_920])
    expect(orders.every((o) => o.couponCode === 'WELCOME20')).toBe(true)
    expect(selectRenewableEntitlement(store.getState(), 'usr_student', 'crs_python')).toBeDefined()
    const welcome = selectCoupons(store.getState()).find((c) => c.code === 'WELCOME20')
    expect(welcome?.redeemedBy.filter((id) => id === 'usr_student')).toHaveLength(1)
  })

  it('grants nothing and records failed orders when the payment is declined', async () => {
    const store = await studentStore()
    const before = selectOrders(store.getState()).length
    const result = await store.dispatch(
      payForCart({ priceIds: ['prc_py_90'], simulateFailure: true }),
    )
    expect(result.payload).toMatch(/declined/)
    expect(selectOrders(store.getState()).length).toBe(before + 1)
    expect(selectOrders(store.getState())[0]?.status).toBe('failed')
    expect(
      selectRenewableEntitlement(store.getState(), 'usr_student', 'crs_python'),
    ).toBeUndefined()
  })

  it('refuses two plans of the same course, unknown plans and visitors', async () => {
    const store = await studentStore()
    const twice = await store.dispatch(payForCart({ priceIds: ['prc_ssc_30', 'prc_ssc_180'] }))
    expect(twice.payload).toBe('Keep one plan per course in your cart.')
    const unknown = await store.dispatch(payForCart({ priceIds: ['prc_nope'] }))
    expect(unknown.payload).toMatch(/no longer available/)
    const visitor = await makeStore().dispatch(payForCart({ priceIds: ['prc_py_90'] }))
    expect(visitor.payload).toBe('Please log in to continue.')
  })
})
