import { describe, expect, it } from 'vitest'

import { login } from '@/features/auth/store/authSlice'
import { selectAccounts, selectCurrentUser } from '@/features/auth'
import { selectOrders } from '@/features/checkout'
import { selectSiteConfig } from '@/features/cms/store/cmsSlice'
import { selectAllEntitlements } from '@/features/library'
import { DAY_MS } from '@/lib/date'
import { makeStore } from '@/store'

import { lastReminders } from '../../renewals'
import { selectAuditEntries } from '../auditSlice'
import { selectBatches } from '../batchesSlice'
import { bulkAccess, bulkRestrict, saveBatch } from './bulkCommands'
import { bulkExtendAccess, sendRenewalReminders } from './renewalCommands'
import { refundOrder } from './salesCommands'
import { saveAnnouncement, saveHomepage, saveMenu } from './siteCommands'
import { withTestApi } from '@/test/api'

withTestApi({ each: true })

const OWNER = { email: 'admin@demo.in', password: 'Admin@1234' }
const CO_ADMIN = { email: 'coadmin@demo.in', password: 'Admin@1234' }

async function storeAs(credentials: { email: string; password: string }) {
  const store = makeStore()
  await store.dispatch(login(credentials))
  return store
}

const entitlement = (store: ReturnType<typeof makeStore>, id: string) =>
  selectAllEntitlements(store.getState()).find((e) => e.id === id)

describe('refunds', () => {
  it('refunds a paid order and removes the access it gave', async () => {
    const store = await storeAs(OWNER)
    // ent_2002 (Arjun, Python) comes from order ord_3c4d5e.
    const result = await store.dispatch(
      refundOrder({ orderId: 'ord_3c4d5e', reason: 'Course did not suit him' }),
    )
    expect(result.payload).toMatchObject({ removedAccess: 1 })
    const order = selectOrders(store.getState()).find((o) => o.id === 'ord_3c4d5e')
    expect(order).toMatchObject({ status: 'refunded', refund: { byName: 'Anita Rao' } })
    expect(entitlement(store, 'ent_2002')?.status).toBe('revoked')
    expect(selectAuditEntries(store.getState())[0]?.summary).toMatch(
      /Refunded ₹1,299 to Arjun Nair/,
    )
  })

  it('can keep the access (goodwill refund), and never refunds twice', async () => {
    const store = await storeAs(OWNER)
    await store.dispatch(
      refundOrder({ orderId: 'ord_3c4d5e', reason: 'Goodwill refund', keepAccess: true }),
    )
    expect(entitlement(store, 'ent_2002')?.status).toBe('active')
    const again = await store.dispatch(
      refundOrder({ orderId: 'ord_3c4d5e', reason: 'Goodwill refund' }),
    )
    expect(again.payload).toBe('This order is already refunded.')
  })

  it('needs a reason and the refund permission', async () => {
    const owner = await storeAs(OWNER)
    expect(
      (await owner.dispatch(refundOrder({ orderId: 'ord_3c4d5e', reason: 'no' }))).payload,
    ).toMatch(/reason/)
    expect(
      (await owner.dispatch(refundOrder({ orderId: 'ord_t0e5f6', reason: 'Failed payment' })))
        .payload,
    ).toBe('Only paid orders can be refunded.')
    // Co-admins see orders but cannot refund.
    const coAdmin = await storeAs(CO_ADMIN)
    expect(
      (await coAdmin.dispatch(refundOrder({ orderId: 'ord_3c4d5e', reason: 'Asked nicely' })))
        .payload,
    ).toBe('You do not have permission to do this.')
  })
})

describe('renewals', () => {
  it('sends one reminder per person and records which access it was about', async () => {
    const store = await storeAs(CO_ADMIN)
    // ent_1002 and ent_1004 both belong to Priya; ent_2002 to Arjun.
    const result = await store.dispatch(
      sendRenewalReminders({ entitlementIds: ['ent_1002', 'ent_1004', 'ent_2002'] }),
    )
    expect(result.payload).toEqual({ done: ['Priya Sharma', 'Arjun Nair'], skipped: [] })
    const reminded = lastReminders(selectAuditEntries(store.getState()))
    expect([...reminded.keys()]).toEqual(['ent_1002', 'ent_1004', 'ent_2002'])
  })

  it('skips removed access and restricted accounts', async () => {
    const store = await storeAs(CO_ADMIN)
    // ent_2004 is Suresh's removed access (and Suresh is restricted).
    const result = await store.dispatch(sendRenewalReminders({ entitlementIds: ['ent_2004'] }))
    expect(result.payload).toBe('Nobody to remind in this selection.')
  })

  it('extends many access records with the renewal rule', async () => {
    const store = await storeAs(CO_ADMIN)
    const before = Date.parse(entitlement(store, 'ent_2002')?.expiresAt ?? '')
    const result = await store.dispatch(
      bulkExtendAccess({ entitlementIds: ['ent_2002', 'ent_2003'], days: 10 }),
    )
    expect(result.meta.requestStatus).toBe('fulfilled')
    expect(Date.parse(entitlement(store, 'ent_2002')?.expiresAt ?? '') - before).toBe(10 * DAY_MS)
    // ent_2003 had expired: it restarts from today.
    const restarted = Date.parse(entitlement(store, 'ent_2003')?.expiresAt ?? '')
    expect(restarted).toBeGreaterThan(Date.now() + 9 * DAY_MS)
  })
})

describe('bulk access', () => {
  it('gives a group access and skips restricted accounts', async () => {
    const store = await storeAs(CO_ADMIN)
    const result = await store.dispatch(
      bulkAccess({
        userIds: ['usr_1008', 'usr_1009', 'usr_1006'],
        action: 'grant',
        resourceId: 'crs_python',
        validityDays: 30,
        fixedEndsAt: null,
        label: 'Weekend batch',
      }),
    )
    expect(result.payload).toEqual({
      done: ['Aman Joshi', 'Kavya Menon'],
      skipped: [{ name: 'Suresh Kumar', reason: 'Account is restricted' }],
    })
    const granted = selectAllEntitlements(store.getState()).filter(
      (e) => e.resource.id === 'crs_python' && e.productName === 'Weekend batch',
    )
    expect(granted.map((e) => e.userId)).toEqual(['usr_1008', 'usr_1009'])
  })

  it('removes access only from people who have it', async () => {
    const store = await storeAs(CO_ADMIN)
    const result = await store.dispatch(
      bulkAccess({
        userIds: ['usr_1002', 'usr_1003'],
        action: 'revoke',
        resourceId: 'crs_python',
        validityDays: null,
        fixedEndsAt: null,
        label: '',
      }),
    )
    expect(result.payload).toEqual({
      done: ['Arjun Nair'],
      skipped: [{ name: 'Fatima Khan', reason: 'Has no access to this content' }],
    })
    expect(entitlement(store, 'ent_2002')?.status).toBe('revoked')
  })

  it('lets only owners restrict in bulk, never staff', async () => {
    const coAdmin = await storeAs(CO_ADMIN)
    const denied = await coAdmin.dispatch(
      bulkRestrict({ userIds: ['usr_1008'], restrict: true, reason: 'Spam sign-ups' }),
    )
    expect(denied.payload).toBe('You do not have permission to do this.')
    const coAdminId = selectCurrentUser(coAdmin.getState())?.id ?? ''
    const owner = await storeAs(OWNER)
    const result = await owner.dispatch(
      bulkRestrict({
        userIds: ['usr_1008', coAdminId],
        restrict: true,
        reason: 'Spam sign-ups',
      }),
    )
    expect(result.payload).toMatchObject({ done: ['Aman Joshi'] })
    const accounts = selectAccounts(owner.getState())
    expect(accounts.find((a) => a.id === 'usr_1008')?.status).toBe('blocked')
    expect(accounts.find((a) => a.id === coAdminId)?.status).toBe('active')
  })

  it('saves a named group without duplicates', async () => {
    const store = await storeAs(CO_ADMIN)
    await store.dispatch(
      saveBatch({ id: null, name: 'Weekend batch', userIds: ['usr_1001', 'usr_1001'] }),
    )
    expect(selectBatches(store.getState())[0]).toMatchObject({
      name: 'Weekend batch',
      userIds: ['usr_1001'],
      createdBy: 'Karan Mehta',
    })
  })
})

describe('site settings', () => {
  it('updates the announcement and shows it again when the text changes', async () => {
    const store = await storeAs(OWNER)
    const previous = selectSiteConfig(store.getState()).announcement
    await store.dispatch(
      saveAnnouncement({
        announcement: { ...previous, message: 'New batch from 15 January' },
        previous,
      }),
    )
    const next = selectSiteConfig(store.getState()).announcement
    expect(next.message).toBe('New batch from 15 January')
    expect(next.id).not.toBe(previous.id)
  })

  it('checks menu links and keeps at least one homepage section', async () => {
    const store = await storeAs(OWNER)
    const bad = await store.dispatch(saveMenu({ menu: [{ label: 'Evil', to: 'javascript:x' }] }))
    expect(bad.payload).toMatch(/site path/)
    const sections = selectSiteConfig(store.getState()).homepage
    const hidden = await store.dispatch(
      saveHomepage({ sections: sections.map((s) => ({ ...s, visible: false })) }),
    )
    expect(hidden.payload).toBe('Show at least one section on the homepage.')
    const reordered = [...sections].reverse()
    await store.dispatch(saveHomepage({ sections: reordered }))
    expect(selectSiteConfig(store.getState()).homepage[0]?.type).toBe('cta')
  })

  it('is open to co-admins (site.write) and closed to learners', async () => {
    const coAdmin = await storeAs(CO_ADMIN)
    const allowed = await coAdmin.dispatch(saveMenu({ menu: [{ label: 'Home', to: '/' }] }))
    expect(allowed.meta.requestStatus).toBe('fulfilled')
    const learner = await storeAs({ email: 'member@demo.in', password: 'Demo@1234' })
    const result = await learner.dispatch(saveMenu({ menu: [{ label: 'Home', to: '/' }] }))
    expect(result.payload).toBe('You do not have permission to do this.')
  })
})
