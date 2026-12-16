import { describe, expect, it } from 'vitest'

import { addDays, daysUntil, laterOf } from './date'
import { discountPercent, formatDuration, formatPrice, pluralize } from './format'
import { safeRedirectPath } from './safeRedirect'

describe('formatPrice', () => {
  it('formats whole rupees without decimals', () => {
    expect(formatPrice(49900)).toBe('₹499')
    expect(formatPrice(249900)).toBe('₹2,499')
  })
  it('keeps paise when present', () => {
    expect(formatPrice(49950)).toBe('₹499.50')
  })
})

describe('discountPercent', () => {
  it('rounds the saving', () => expect(discountPercent(49900, 199900)).toBe(75))
  it('is 0 without a higher compare price', () => {
    expect(discountPercent(49900, null)).toBe(0)
    expect(discountPercent(49900, 49900)).toBe(0)
  })
})

describe('formatDuration / pluralize', () => {
  it('formats minutes', () => {
    expect(formatDuration(45)).toBe('45m')
    expect(formatDuration(120)).toBe('2h')
    expect(formatDuration(135)).toBe('2h 15m')
  })
  it('pluralizes', () => {
    expect(pluralize(1, 'day')).toBe('1 day')
    expect(pluralize(3, 'day')).toBe('3 days')
  })
})

describe('date helpers', () => {
  const now = Date.parse('2026-12-02T00:00:00Z')
  it('counts days until a date', () => {
    expect(daysUntil(addDays(now, 5), now)).toBe(5)
    expect(daysUntil(addDays(now, -2), now)).toBe(-2)
  })
  it('picks the later date', () => {
    expect(laterOf('2026-01-01T00:00:00Z', '2027-01-01T00:00:00Z')).toBe('2027-01-01T00:00:00Z')
  })
})

describe('safeRedirectPath', () => {
  it('allows same-site paths', () =>
    expect(safeRedirectPath('/library?tab=1')).toBe('/library?tab=1'))
  it('blocks external and protocol-relative URLs', () => {
    expect(safeRedirectPath('https://evil.com')).toBe('/')
    expect(safeRedirectPath('//evil.com')).toBe('/')
    expect(safeRedirectPath(null, '/home')).toBe('/home')
  })
})
