import { describe, expect, it } from 'vitest'

import type { Entitlement } from '@/features/library'
import { addDays } from '@/lib/date'

import { lastReminders, renewalCandidates } from './renewals'
import type { AuditEntry } from './types'

const NOW = Date.parse('2026-12-08T06:30:00.000Z')

function ent(id: string, endsInDays: number, extra: Partial<Entitlement> = {}): Entitlement {
  return {
    id,
    userId: 'usr_1',
    resource: { id: 'crs_a', type: 'course', title: 'A', slug: 'a', path: '/s/crs_a/' },
    status: 'active',
    source: 'purchase',
    productName: 'A — 30 days',
    startsAt: addDays(NOW, -60),
    expiresAt: addDays(NOW, endsInDays),
    orderId: 'ord_1',
    ...extra,
  }
}

describe('renewalCandidates', () => {
  it('lists access ending within the window, soonest first, never removed access', () => {
    const list = [
      ent('late', 20, { userId: 'u2' }),
      ent('soon', 3, { userId: 'u3' }),
      ent('removed', 2, { userId: 'u4', status: 'revoked' }),
      ent('far', 90, { userId: 'u5' }),
    ]
    expect(renewalCandidates(list, '7', NOW).map((e) => e.id)).toEqual(['soon'])
    expect(renewalCandidates(list, '30', NOW).map((e) => e.id)).toEqual(['soon', 'late'])
  })

  it('lists recently ended access only when the user has not renewed it', () => {
    const list = [
      ent('ended', -5),
      ent('renewedOld', -3, { userId: 'u2' }),
      ent('renewedNew', 40, { userId: 'u2', id: 'renewedNew' }),
      ent('longAgo', -45, { userId: 'u3' }),
    ]
    expect(renewalCandidates(list, 'ended', NOW).map((e) => e.id)).toEqual(['ended'])
  })
})

describe('lastReminders', () => {
  it('keeps the latest reminder per access record', () => {
    const entry = (id: string, at: string, targetIds: string[]): AuditEntry => ({
      id,
      at,
      actorId: 'a',
      actorName: 'A',
      actorRole: 'owner',
      action: 'access.reminded',
      summary: '',
      targetIds,
    })
    const map = lastReminders([
      entry('new', '2026-12-08T00:00:00.000Z', ['e1']),
      entry('old', '2026-12-01T00:00:00.000Z', ['e1', 'e2']),
    ])
    expect(map.get('e1')).toBe('2026-12-08T00:00:00.000Z')
    expect(map.get('e2')).toBe('2026-12-01T00:00:00.000Z')
  })
})
