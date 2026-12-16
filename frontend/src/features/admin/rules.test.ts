import { describe, expect, it } from 'vitest'

import {
  EMPTY_PROFILE,
  ROLE_PERMISSIONS,
  type Account,
  type AdminRole,
  type User,
} from '@/features/auth'

import { checkGrant, checkRestriction, checkRoleChange, classifyFile } from './rules'

const account = (
  id: string,
  adminRole: AdminRole | null = null,
  extra: Partial<Account> = {},
): Account => ({
  id,
  name: id,
  email: `${id}@example.in`,
  phone: null,
  adminRole,
  profile: EMPTY_PROFILE,
  status: 'active',
  blockedReason: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastActiveAt: null,
  ...extra,
})

const actor = (id: string, role: AdminRole): User => ({
  id,
  name: id,
  email: `${id}@example.in`,
  phone: null,
  adminRole: role,
  permissions: ROLE_PERMISSIONS[role],
  profile: EMPTY_PROFILE,
  createdAt: '2026-01-01T00:00:00.000Z',
})

const owner = account('owner', 'owner')
const coAdmin = account('co', 'co_admin')
const learner = account('learner')
const accounts = [owner, coAdmin, learner]

describe('checkRoleChange', () => {
  it('lets the owner make a learner a co-admin and remove a co-admin', () => {
    const me = actor('owner', 'owner')
    expect(
      checkRoleChange({ actor: me, target: learner, nextRole: 'co_admin', accounts }),
    ).toBeNull()
    expect(checkRoleChange({ actor: me, target: coAdmin, nextRole: null, accounts })).toBeNull()
  })

  it('never lets a co-admin change the admin (or anyone)', () => {
    const me = actor('co', 'co_admin')
    expect(checkRoleChange({ actor: me, target: owner, nextRole: null, accounts })).toMatch(
      /only the admin/i,
    )
    expect(checkRoleChange({ actor: me, target: learner, nextRole: 'co_admin', accounts })).toMatch(
      /only the admin/i,
    )
  })

  it('blocks self-changes, handing out ownership, and removing the last owner', () => {
    const me = actor('owner', 'owner')
    expect(checkRoleChange({ actor: me, target: owner, nextRole: null, accounts })).toMatch(
      /your own role/,
    )
    expect(checkRoleChange({ actor: me, target: learner, nextRole: 'owner', accounts })).toMatch(
      /ownership/i,
    )
    const secondOwner = actor('owner2', 'owner')
    expect(
      checkRoleChange({ actor: secondOwner, target: owner, nextRole: null, accounts }),
    ).toMatch(/last admin/)
    const twoOwners = [...accounts, account('owner2', 'owner')]
    expect(
      checkRoleChange({
        actor: secondOwner,
        target: owner,
        nextRole: 'co_admin',
        accounts: twoOwners,
      }),
    ).toBeNull()
  })

  it('does not give a staff role to a restricted account', () => {
    const blocked = account('blocked', null, { status: 'blocked' })
    expect(
      checkRoleChange({
        actor: actor('owner', 'owner'),
        target: blocked,
        nextRole: 'support',
        accounts,
      }),
    ).toMatch(/restricted/)
  })
})

describe('checkRestriction', () => {
  const me = actor('owner', 'owner')

  it('needs users.manage (co-admins cannot restrict)', () => {
    expect(
      checkRestriction({
        actor: actor('co', 'co_admin'),
        target: learner,
        restrict: true,
        reason: 'Sharing login',
      }),
    ).toMatch(/only the admin/i)
  })

  it('requires a reason, and never restricts staff or yourself', () => {
    expect(checkRestriction({ actor: me, target: learner, restrict: true, reason: 'no' })).toMatch(
      /reason/,
    )
    expect(
      checkRestriction({ actor: me, target: learner, restrict: true, reason: 'Sharing login' }),
    ).toBeNull()
    expect(
      checkRestriction({ actor: me, target: coAdmin, restrict: true, reason: 'Sharing login' }),
    ).toMatch(/staff role/)
    expect(
      checkRestriction({ actor: me, target: owner, restrict: true, reason: 'Sharing login' }),
    ).toMatch(/your own/)
    expect(checkRestriction({ actor: me, target: learner, restrict: false })).toBeNull()
  })
})

describe('checkGrant', () => {
  const now = Date.parse('2026-12-08T00:00:00.000Z')
  const base = { target: learner, validityDays: 30, fixedEndsAt: null, now }

  it('lets co-admins and support give access, not editors', () => {
    expect(checkGrant({ ...base, actor: actor('co', 'co_admin') })).toBeNull()
    expect(checkGrant({ ...base, actor: actor('s', 'support') })).toBeNull()
    expect(checkGrant({ ...base, actor: actor('e', 'editor') })).toMatch(/permission/)
  })

  it('validates the period and the account', () => {
    const me = actor('co', 'co_admin')
    expect(checkGrant({ ...base, actor: me, validityDays: 0 })).toMatch(/days/)
    expect(checkGrant({ ...base, actor: me, validityDays: 4000 })).toMatch(/at most/)
    expect(
      checkGrant({
        ...base,
        actor: me,
        validityDays: null,
        fixedEndsAt: '2026-12-01T00:00:00.000Z',
      }),
    ).toMatch(/future/)
    expect(
      checkGrant({
        ...base,
        actor: me,
        validityDays: null,
        fixedEndsAt: '2027-03-01T00:00:00.000Z',
      }),
    ).toBeNull()
    expect(
      checkGrant({ ...base, actor: me, target: account('b', null, { status: 'blocked' }) }),
    ).toMatch(/restricted/)
  })
})

describe('classifyFile', () => {
  it('detects every supported kind from the extension (case-insensitive)', () => {
    expect(classifyFile('Lesson 1.MP4', 10)).toEqual({ ok: true, kind: 'video' })
    expect(classifyFile('podcast.mp3', 10)).toEqual({ ok: true, kind: 'audio' })
    expect(classifyFile('notes.pdf', 10)).toEqual({ ok: true, kind: 'pdf' })
    expect(classifyFile('slides.pptx', 10)).toEqual({ ok: true, kind: 'document' })
    expect(classifyFile('cover.webp', 10)).toEqual({ ok: true, kind: 'image' })
    expect(classifyFile('bundle.zip', 10)).toEqual({ ok: true, kind: 'file' })
  })

  it('rejects unsupported types (incl. SVG), empty and oversized files', () => {
    expect(classifyFile('logo.svg', 10)).toMatchObject({ ok: false })
    expect(classifyFile('setup.exe', 10)).toMatchObject({ ok: false })
    expect(classifyFile('noextension', 10)).toMatchObject({ ok: false })
    expect(classifyFile('empty.pdf', 0)).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/empty/),
    })
    expect(classifyFile('huge.jpg', 21 * 1024 * 1024)).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/20 MB/),
    })
  })
})
