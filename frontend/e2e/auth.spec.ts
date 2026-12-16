import { expect } from '@playwright/test'

import { googlePerson, logIn, resetData, STUDENT, test } from './helpers.ts'

test.beforeAll(({ request }) => resetData(request))

test('the eye button shows and hides the password', async ({ page }) => {
  await page.goto('/login')
  const password = page.getByLabel(/^Password/)
  await password.fill('Secret@123')
  await expect(password).toHaveAttribute('type', 'password')
  await page.getByRole('button', { name: 'Show password' }).click()
  await expect(password).toHaveAttribute('type', 'text')
  await expect(password).toHaveValue('Secret@123')
  await page.getByRole('button', { name: 'Hide password' }).click()
  await expect(password).toHaveAttribute('type', 'password')
})

test('no request ever contains the typed password', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => sent.push(`${r.method()} ${r.url()} ${r.postData() ?? ''}`))

  await logIn(page, STUDENT)
  await page.goto('/account/profile')
  await page.getByRole('tab', { name: 'Password & devices' }).click()
  await page.getByLabel('Current password').fill(STUDENT.password)
  await page.getByLabel('New password', { exact: true }).fill('Changed@123')
  await page.getByLabel('Confirm new password').fill('Changed@123')
  await page.getByRole('button', { name: 'Change password' }).click()
  await expect(page.getByText('Password changed.')).toBeVisible()

  const all = sent.join('\n')
  expect(all).toContain('/auth/login')
  expect(all).toContain('/me/password')
  expect(all).toContain('"sealed"')
  for (const password of [STUDENT.password, 'Changed@123']) {
    expect(all).not.toContain(password)
    expect(all).not.toContain(encodeURIComponent(password))
  }
})

test('signs up with Google and goes to the goals step', async ({ page, request }) => {
  await googlePerson(request, 'neha@example.com', 'Neha Singh')
  await page.goto('/register')
  await page.getByRole('link', { name: 'Sign up with Google' }).click()
  await page.waitForURL(/\/welcome/)
  // Signed in for real: the session survives a reload.
  await page.reload()
  await page.waitForURL(/\/welcome/)
})

test('logs in again with Google, back to the page they were on', async ({ page, request }) => {
  await googlePerson(request, 'neha@example.com', 'Neha Singh')
  await page.goto('/login?next=/exams')
  await page.getByRole('link', { name: 'Continue with Google' }).click()
  await page.waitForURL(/\/exams$/)
})

test('a password account gets Google connected by logging in once', async ({ open, request }) => {
  const page = await open(undefined, '/register')
  await page.getByLabel('Full name').fill('Asha Rao')
  await page.getByLabel(/^Email/).fill('asha@example.com')
  await page.getByLabel('Mobile number').fill('9876543210')
  await page.getByLabel(/^Password/).fill('Strong1234')
  await page.getByLabel('Confirm password').fill('Strong1234')
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Create account' }).click()
  await page.waitForURL(/\/welcome/)

  await googlePerson(request, 'asha@example.com', 'Asha Rao')
  const later = await open(undefined, '/login')
  await later.getByRole('link', { name: 'Continue with Google' }).click()
  await expect(later.getByRole('alert')).toContainText('Log in with your password once')
  await later.getByLabel(/^Email/).fill('asha@example.com')
  await later.getByLabel(/^Password/).fill('Strong1234')
  await later.getByRole('button', { name: 'Log in', exact: true }).click()
  await later.waitForURL((url) => url.pathname === '/')

  const third = await open(undefined, '/login')
  await third.getByRole('link', { name: 'Continue with Google' }).click()
  await third.waitForURL((url) => url.pathname === '/')
})

test('a visitor can use the forgotten-password page', async ({ page }) => {
  await page.goto('/forgot-password')
  await page.getByLabel(/^Email/).click()
  await page.getByLabel(/^Email/).fill('student@demo.in')
  await expect(page).toHaveURL(/forgot-password/)
})
