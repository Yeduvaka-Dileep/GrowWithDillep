import { describe, expect, it } from 'vitest'

import { isExternalUrl } from './links'
import { youtubeId } from './youtube'

describe('isExternalUrl', () => {
  it('tells other websites from pages of this app', () => {
    expect(isExternalUrl('https://ssc.gov.in')).toBe(true)
    expect(isExternalUrl('//cdn.example.com/x')).toBe(true)
    expect(isExternalUrl('/courses?next=https://x.in')).toBe(false)
    expect(isExternalUrl('#plans')).toBe(false)
  })
})

describe('youtubeId', () => {
  it.each([
    'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s',
    'https://youtu.be/dQw4w9WgXcQ?si=share',
    'youtube.com/shorts/dQw4w9WgXcQ',
    'https://m.youtube.com/live/dQw4w9WgXcQ',
    ' https://www.youtube.com/embed/dQw4w9WgXcQ ',
  ])('reads %s', (link) => expect(youtubeId(link)).toBe('dQw4w9WgXcQ'))

  it.each([
    '',
    'https://vimeo.com/12345',
    'https://youtube.com.evil.in/watch?v=dQw4w9WgXcQ',
    'https://www.youtube.com/@channel',
    'https://www.youtube.com/playlist?list=PL1',
    'javascript:alert(1)',
  ])('refuses "%s"', (link) => expect(youtubeId(link)).toBeNull())
})
