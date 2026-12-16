import { expect, it } from 'vitest'

import { MOCK_HOMEPAGE } from '@/test/fixtures/mockHomepage'
import { MOCK_SITE_CONFIG } from '@/test/fixtures/mockSiteConfig'

import { normalizeSite } from './normalizeSite'

it('treats a block for every goal as a block for everyone', () => {
  const [first, second] = MOCK_HOMEPAGE
  const site = {
    ...MOCK_SITE_CONFIG,
    homepage: [
      { ...first!, audience: { who: 'everyone' as const, interests: ['a', 'b'] } },
      { ...second!, audience: { who: 'everyone' as const, interests: ['a'] } },
    ],
  }
  const result = normalizeSite(site, ['a', 'b']).homepage
  expect(result.map((s) => s.audience.interests)).toEqual([[], ['a']])
})
