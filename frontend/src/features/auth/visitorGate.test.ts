import { describe, expect, it } from 'vitest'

import { gatedTarget, isOpenHref, isOpenPage } from './visitorGate'

function element(html: string, selector: string) {
  document.body.innerHTML = html
  return document.querySelector(selector)
}

describe('visitor gate', () => {
  it('is off on the login, sign-up and legal pages', () => {
    expect(isOpenPage('/login')).toBe(true)
    expect(isOpenPage('/register')).toBe(true)
    expect(isOpenPage('/legal/terms')).toBe(true)
    for (const page of ['/forgot-password', '/reset-password', '/verify-email', '/auth/complete']) {
      expect(isOpenPage(page)).toBe(true)
    }
    expect(isOpenPage('/')).toBe(false)
    expect(isOpenPage('/courses')).toBe(false)
  })

  it('lets visitors follow only home, auth, legal and in-page links', () => {
    expect(isOpenHref('/')).toBe(true)
    expect(isOpenHref('/login?next=%2F')).toBe(true)
    expect(isOpenHref('#main')).toBe(true)
    expect(isOpenHref('/courses/x')).toBe(false)
    expect(isOpenHref('https://example.com/login')).toBe(false)
  })

  it('gates buttons, links, fields and chips; not text, the theme switch or close buttons', () => {
    expect(gatedTarget(element('<button><span id="t">Buy</span></button>', '#t'))).not.toBeNull()
    expect(gatedTarget(element('<a href="/courses/x" id="t">x</a>', '#t'))).not.toBeNull()
    expect(gatedTarget(element('<input id="t" />', '#t'))).not.toBeNull()
    expect(gatedTarget(element('<div role="button" id="t">chip</div>', '#t'))).not.toBeNull()
    expect(gatedTarget(element('<p id="t">Just text</p>', '#t'))).toBeNull()
    expect(gatedTarget(element('<button data-guest-ok id="t">Dark</button>', '#t'))).toBeNull()
    expect(gatedTarget(element('<button aria-label="Close" id="t">x</button>', '#t'))).toBeNull()
    expect(gatedTarget(element('<a href="/register" id="t">Sign up</a>', '#t'))).toBeNull()
  })
})
