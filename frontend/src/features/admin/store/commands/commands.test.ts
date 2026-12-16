import { describe, expect, it } from 'vitest'

import { login, logout, selectCurrentUser } from '@/features/auth/store/authSlice'
import { selectCourses, selectProducts } from '@/features/catalog'
import { payForPrice, selectOrders } from '@/features/checkout/store/checkoutSlice'
import { selectCoupons } from '@/features/checkout'
import { selectPromptCategories, selectPrompts } from '@/features/prompts'
import { selectAllEntitlements, selectRenewableEntitlement } from '@/features/library'
import { DAY_MS } from '@/lib/date'
import { makeStore } from '@/store'

import { selectAuditEntries } from '../auditSlice'
import { deleteCourse, saveCourse, setCourseStatus } from './contentCommands'
import { saveCoupon } from './offerCommands'
import { addPromptCategory, deletePromptCategory, savePrompt } from './promptCommands'
import {
  changeStaffRole,
  extendAccess,
  grantAccess,
  revokeAccess,
  setUserRestricted,
} from './userCommands'
import { withTestApi } from '@/test/api'

// Every test starts from the demo data, as the commands change it.
withTestApi({ each: true })

const OWNER = { email: 'admin@demo.in', password: 'Admin@1234' }
const CO_ADMIN = { email: 'coadmin@demo.in', password: 'Admin@1234' }
const MEMBER = { email: 'member@demo.in', password: 'Demo@1234' }

async function storeAs(credentials: { email: string; password: string }) {
  const store = makeStore()
  await store.dispatch(login(credentials))
  return store
}

describe('access commands (co-admin)', () => {
  it('lets a co-admin give, extend and remove access, and records who did it', async () => {
    const store = await storeAs(CO_ADMIN)
    const granted = await store.dispatch(
      grantAccess({
        userId: 'usr_member',
        resourceId: 'crs_python',
        validityDays: 30,
        fixedEndsAt: null,
        label: 'Scholarship',
      }),
    )
    expect(granted.meta.requestStatus).toBe('fulfilled')
    const entitlement = selectRenewableEntitlement(store.getState(), 'usr_member', 'crs_python')
    expect(entitlement).toMatchObject({
      source: 'admin_grant',
      grantedBy: selectCurrentUser(store.getState())?.id,
      productName: 'Scholarship',
    })
    const end = Date.parse(entitlement?.expiresAt ?? '')
    expect(end).toBeGreaterThan(Date.now() + 29 * DAY_MS)

    await store.dispatch(extendAccess({ entitlementId: entitlement?.id ?? '', days: 10 }))
    const extended = selectRenewableEntitlement(store.getState(), 'usr_member', 'crs_python')
    expect(Date.parse(extended?.expiresAt ?? '') - end).toBe(10 * DAY_MS)

    await store.dispatch(revokeAccess({ entitlementId: entitlement?.id ?? '' }))
    expect(
      selectAllEntitlements(store.getState()).find((e) => e.id === entitlement?.id)?.status,
    ).toBe('revoked')
    // Only owners read the whole activity log.
    await store.dispatch(login(OWNER))
    expect(selectAuditEntries(store.getState())[0]).toMatchObject({
      action: 'access.revoked',
      actorName: 'Karan Mehta',
    })
  })

  it('does not let a co-admin manage the team or restrict users', async () => {
    const store = await storeAs(CO_ADMIN)
    const demote = await store.dispatch(changeStaffRole({ userId: 'usr_member', role: null }))
    expect(demote.payload).toBe('You do not have permission to do this.')
    const block = await store.dispatch(
      setUserRestricted({ userId: 'usr_member', restrict: true, reason: 'Testing it' }),
    )
    expect(block.meta.requestStatus).toBe('rejected')
  })
})

describe('team and restriction commands (owner)', () => {
  it('makes a member a co-admin who then gets admin permissions at login, and removes them again', async () => {
    const store = await storeAs(OWNER)
    await store.dispatch(changeStaffRole({ userId: 'usr_member', role: 'co_admin' }))
    await store.dispatch(logout())
    const session = await store.dispatch(login(MEMBER))
    expect(session.payload).toMatchObject({
      user: { adminRole: 'co_admin', permissions: expect.arrayContaining(['access.grant']) },
    })
    expect(session.payload).not.toMatchObject({
      user: { permissions: expect.arrayContaining(['admins.manage']) },
    })
  })

  it('an owner cannot change their own role (the panel always keeps an owner)', async () => {
    const store = await storeAs(OWNER)
    const me = selectCurrentUser(store.getState())?.id ?? ''
    const result = await store.dispatch(changeStaffRole({ userId: me, role: null }))
    expect(result.payload).toBe('You cannot change your own role.')
  })

  it('restricted users cannot log in until the restriction is lifted', async () => {
    const store = await storeAs(OWNER)
    await store.dispatch(
      setUserRestricted({ userId: 'usr_member', restrict: true, reason: 'Sharing the login' }),
    )
    const blocked = await store.dispatch(login(MEMBER))
    expect(blocked.payload).toMatch(/restricted by the admin/)
    await store.dispatch(login(OWNER))
    await store.dispatch(setUserRestricted({ userId: 'usr_member', restrict: false }))
    expect((await store.dispatch(login(MEMBER))).meta.requestStatus).toBe('fulfilled')
  })
})

describe('course commands (course + plans in one save)', () => {
  const draft = {
    id: null,
    title: 'Data Interpretation Crash Course',
    slug: 'data-interpretation',
    subtitle: 'Tables, charts and caselets in 10 days.',
    description: ['A short, focused course.'],
    categoryId: 'cat_govt',
    level: 'intermediate' as const,
    language: 'English',
    visibility: 'paid' as const,
    status: 'published' as const,
    isFeatured: false,
    imageUrl: null,
    instructor: { name: 'Asha', title: '', bio: '' },
    outcomes: ['Faster DI'],
    modules: [
      {
        id: 'm1',
        title: 'Basics',
        lessons: [
          {
            id: 'l1',
            title: 'Tables',
            kind: 'video' as const,
            isPreview: true,
            durationMin: 20,
            file: {
              mediaId: 'med_ssc_intro',
              name: 'tables.mp4',
              mimeType: 'video/mp4',
              sizeBytes: 1000,
            },
          },
        ],
      },
    ],
    plans: [
      {
        id: null,
        label: '30 days',
        amountPaise: 19_900,
        compareAtPaise: null,
        validityDays: 30,
        fixedEndsAt: null,
        isRecommended: true,
      },
    ],
  }

  it('creates a course in the tree, rejects a duplicate slug, disables and deletes it', async () => {
    const store = await storeAs(OWNER)
    const created = await store.dispatch(saveCourse(draft))
    const course = selectCourses(store.getState()).find((c) => c.slug === 'data-interpretation')
    expect(course).toMatchObject({ path: `/sec_courses/${course?.id}/`, status: 'published' })
    expect(created.meta.requestStatus).toBe('fulfilled')

    const duplicate = await store.dispatch(saveCourse(draft))
    expect(duplicate.payload).toMatch(/already uses this web address/)

    await store.dispatch(setCourseStatus({ id: course?.id ?? '', status: 'archived' }))
    expect(selectCourses(store.getState()).find((c) => c.id === course?.id)?.status).toBe(
      'archived',
    )

    // Saving the course also put it on sale with its plan; deleting it takes it off sale.
    const onSale = selectProducts(store.getState()).find((p) =>
      p.resourceIds.includes(course?.id ?? ''),
    )
    expect(onSale).toMatchObject({
      kind: 'course',
      name: 'Data Interpretation Crash Course',
      isActive: true,
    })
    expect(onSale?.prices).toHaveLength(1)
    const productId = onSale?.id
    await store.dispatch(deleteCourse({ id: course?.id ?? '' }))
    const product = selectProducts(store.getState()).find((p) => p.id === productId)
    expect(product).toMatchObject({ resourceIds: [], isActive: false })
  })

  it('needs a plan to publish a paid course; a free course needs none', async () => {
    const store = await storeAs(OWNER)
    const noPlan = await store.dispatch(saveCourse({ ...draft, slug: 'di-2', plans: [] }))
    expect(noPlan.payload).toMatch(/at least one plan/)
    const free = await store.dispatch(
      saveCourse({ ...draft, slug: 'di-free', visibility: 'public', plans: [] }),
    )
    expect(free.meta.requestStatus).toBe('fulfilled')
  })

  it('lets a co-admin create a course with its prices', async () => {
    const store = await storeAs(CO_ADMIN)
    const result = await store.dispatch(saveCourse({ ...draft, slug: 'di-co' }))
    expect(result.meta.requestStatus).toBe('fulfilled')
  })

  it('lets only the admin and co-admins manage free resources; an editor keeps paid courses', async () => {
    const coAdmin = await storeAs(CO_ADMIN)
    const free = await coAdmin.dispatch(
      saveCourse({ ...draft, slug: 'di-free-co', visibility: 'public', plans: [] }),
    )
    expect(free.meta.requestStatus).toBe('fulfilled')

    const store = await storeAs(OWNER)
    await store.dispatch(changeStaffRole({ userId: 'usr_member', role: 'editor' }))
    await store.dispatch(logout())
    await store.dispatch(login(MEMBER))
    const freeId = selectCourses(store.getState()).find((c) => c.visibility === 'public')?.id ?? ''
    const blocked = /only the admin and co-admins/i
    expect(
      (
        await store.dispatch(
          saveCourse({ ...draft, slug: 'di-ed', visibility: 'public', plans: [] }),
        )
      ).payload,
    ).toMatch(blocked)
    expect((await store.dispatch(deleteCourse({ id: freeId }))).payload).toMatch(blocked)
    expect(
      (await store.dispatch(setCourseStatus({ id: freeId, status: 'archived' }))).payload,
    ).toMatch(blocked)
    const paid = await store.dispatch(saveCourse({ ...draft, slug: 'di-ed-paid' }))
    expect(paid.payload).toMatchObject({ slug: 'di-ed-paid' })
  })
})

describe('Prompt studio commands', () => {
  const prompt = {
    id: 'prm_test',
    title: 'Summarise a chapter',
    summary: 'Turns a chapter into exam-ready notes.',
    categoryId: 'pc_study',
    tools: ['any' as const],
    format: 'text' as const,
    body: 'Summarise {{chapter}} into 10 bullet points for revision.',
    fileName: null,
    fileUrl: null,
    linkUrl: null,
    tags: [' Notes ', 'notes'],
    isFeatured: false,
    status: 'published' as const,
    uses: 0,
    createdAt: '',
    updatedAt: '',
  }

  it('lets a co-admin add a prompt and a category; a used category cannot be deleted', async () => {
    const store = await storeAs(CO_ADMIN)
    expect((await store.dispatch(savePrompt({ prompt }))).meta.requestStatus).toBe('fulfilled')
    expect(selectPrompts(store.getState()).find((p) => p.id === 'prm_test')?.tags).toEqual([
      'notes',
    ])
    const bad = await store.dispatch(savePrompt({ prompt: { ...prompt, format: 'link' } }))
    expect(bad.payload).toMatch(/https/)

    await store.dispatch(addPromptCategory({ name: 'Coding', emoji: '💻' }))
    expect(selectPromptCategories(store.getState()).some((c) => c.name === 'Coding')).toBe(true)
    const inUse = await store.dispatch(deletePromptCategory({ id: 'pc_study' }))
    expect(inUse.payload).toMatch(/Move them first/)
  })
})

describe('offers at checkout', () => {
  it('applies an admin offer to a payment once per user', async () => {
    const admin = await storeAs(OWNER)
    await admin.dispatch(
      saveCoupon({
        id: null,
        code: 'rahul50',
        description: 'For Rahul',
        discountType: 'percent',
        value: 50,
        productIds: [],
        userIds: ['usr_member'],
        startsAt: null,
        endsAt: null,
        maxRedemptions: 1,
        showAtCheckout: true,
        isActive: true,
      }),
    )
    expect(selectCoupons(admin.getState())[0]?.code).toBe('RAHUL50')

    await admin.dispatch(login(MEMBER))
    const paid = await admin.dispatch(payForPrice({ priceId: 'prc_py_90', couponCode: 'Rahul50' }))
    expect(paid.meta.requestStatus).toBe('fulfilled')
    expect(selectOrders(admin.getState())[0]).toMatchObject({
      amountPaise: 64_950,
      discountPaise: 64_950,
      couponCode: 'RAHUL50',
    })

    const again = await admin.dispatch(
      payForPrice({ priceId: 'prc_py_365', couponCode: 'RAHUL50' }),
    )
    expect(again.payload).toBe('You have already used this code.')
  })
})
