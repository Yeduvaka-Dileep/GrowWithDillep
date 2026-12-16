import { describe, expect, it } from 'vitest'

import { selectRenewableEntitlement } from '@/features/library'
import { DAY_MS } from '@/lib/date'
import { makeStore } from '@/store'
import { signIn, withTestApi } from '@/test/api'

import { payForPrice, selectCheckoutStatus, selectOrders } from './checkoutSlice'

async function signedInStore() {
  const store = makeStore()
  await signIn(store, 'student')
  return store
}

describe('payForPrice', () => {
  withTestApi({ each: true })

  it('records a paid order and renews expired access from today', async () => {
    const store = await signedInStore()
    // The demo student's Spoken English access expired 12 days ago.
    const result = await store.dispatch(payForPrice({ priceId: 'prc_eng_90' }))
    expect(payForPrice.fulfilled.match(result)).toBe(true)

    const entitlement = selectRenewableEntitlement(
      store.getState(),
      'usr_student',
      'crs_spoken_english',
    )
    expect(Date.parse(entitlement?.expiresAt ?? '')).toBeGreaterThan(Date.now() + 89 * DAY_MS)
    expect(Date.parse(entitlement?.expiresAt ?? '')).toBeLessThan(Date.now() + 91 * DAY_MS)

    const [order] = selectOrders(store.getState())
    expect(order).toMatchObject({
      status: 'paid',
      amountPaise: 69_900,
      accessUntil: entitlement?.expiresAt,
    })
    expect(selectCheckoutStatus(store.getState())).toBe('succeeded')
  })

  it('extends active access from its current end date (no lost days)', async () => {
    const store = await signedInStore()
    const before = selectRenewableEntitlement(store.getState(), 'usr_student', 'crs_banking_po')
    await store.dispatch(payForPrice({ priceId: 'prc_bank_90' }))
    const after = selectRenewableEntitlement(store.getState(), 'usr_student', 'crs_banking_po')
    expect(Date.parse(after?.expiresAt ?? '') - Date.parse(before?.expiresAt ?? '')).toBe(
      90 * DAY_MS,
    )
  })

  it('grants nothing when the payment fails', async () => {
    const store = await signedInStore()
    const before = selectRenewableEntitlement(store.getState(), 'usr_student', 'crs_python')
    const result = await store.dispatch(
      payForPrice({ priceId: 'prc_py_90', simulateFailure: true }),
    )
    expect(payForPrice.rejected.match(result)).toBe(true)
    expect(selectRenewableEntitlement(store.getState(), 'usr_student', 'crs_python')).toBe(before)
    expect(selectOrders(store.getState())[0]?.status).toBe('failed')
    expect(selectCheckoutStatus(store.getState())).toBe('failed')
  })

  it('rejects unknown prices and signed-out users', async () => {
    const anonymous = makeStore()
    expect((await anonymous.dispatch(payForPrice({ priceId: 'prc_py_90' }))).payload).toBe(
      'Please log in to continue.',
    )
    const store = await signedInStore()
    expect((await store.dispatch(payForPrice({ priceId: 'prc_missing' }))).payload).toBe(
      'This plan is no longer available.',
    )
  })

  it('ignores a second payment while one is in progress', async () => {
    const store = await signedInStore()
    const ordersBefore = selectOrders(store.getState()).length
    const first = store.dispatch(payForPrice({ priceId: 'prc_py_90' }))
    const second = await store.dispatch(payForPrice({ priceId: 'prc_py_90' }))
    await first
    expect(payForPrice.rejected.match(second) && second.meta.condition).toBe(true)
    expect(selectOrders(store.getState())).toHaveLength(ordersBefore + 1)
  })
})
