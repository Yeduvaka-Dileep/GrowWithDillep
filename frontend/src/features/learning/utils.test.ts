import { describe, expect, it } from 'vitest'

import type { AccessInfo } from '@/features/library'

import { downloadState, isBlockedShortcut, lessonPolicy, watermarkText } from './utils'

const owned = { state: 'owned', canView: true } as AccessInfo
const expired = { state: 'expired', canView: false } as AccessInfo

describe('lessonPolicy', () => {
  it('lets anyone download and print free course files', () => {
    const pdf = lessonPolicy({
      courseType: 'free',
      access: undefined,
      kind: 'pdf',
      isPreview: false,
    })
    expect(pdf).toMatchObject({
      canOpen: true,
      canDownload: true,
      canPrint: true,
      isProtected: false,
    })
    const video = lessonPolicy({
      courseType: 'free',
      access: undefined,
      kind: 'video',
      isPreview: false,
    })
    expect(video).toMatchObject({ canDownload: true, canPrint: false })
  })

  it('keeps paid content in the account: no device download, no print', () => {
    const policy = lessonPolicy({
      courseType: 'paid',
      access: owned,
      kind: 'pdf',
      isPreview: false,
    })
    expect(policy).toMatchObject({
      canOpen: true,
      canDownload: false,
      canPrint: false,
      canSaveToAccount: true,
      isProtected: true,
    })
  })

  it('locks paid lessons without access, except previews; ended access asks to renew', () => {
    const base = { courseType: 'paid' as const, kind: 'video' as const }
    expect(lessonPolicy({ ...base, access: undefined, isPreview: false }).lockedReason).toBe('buy')
    expect(lessonPolicy({ ...base, access: expired, isPreview: false }).lockedReason).toBe('renew')
    expect(lessonPolicy({ ...base, access: expired, isPreview: true })).toMatchObject({
      canOpen: true,
      canSaveToAccount: false,
    })
  })
})

describe('account downloads and protection', () => {
  it('saved downloads stop opening when access ends', () => {
    expect(downloadState(owned)).toBe('available')
    expect(downloadState(expired)).toBe('expired')
    expect(downloadState(undefined)).toBe('locked')
  })

  it('blocks print, save and view-source shortcuts only', () => {
    expect(isBlockedShortcut({ key: 'p', ctrlKey: true, metaKey: false })).toBe(true)
    expect(isBlockedShortcut({ key: 'S', ctrlKey: false, metaKey: true })).toBe(true)
    expect(isBlockedShortcut({ key: 'c', ctrlKey: true, metaKey: false })).toBe(false)
    expect(isBlockedShortcut({ key: 'p', ctrlKey: false, metaKey: false })).toBe(false)
  })

  it('watermarks with the viewer and the time', () => {
    const text = watermarkText({ email: 'a@b.in', phone: '+91 90000 00000' }, Date.UTC(2026, 0, 1))
    expect(text).toContain('a@b.in')
    expect(text).toContain('+91 90000 00000')
  })
})
