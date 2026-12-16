import { expect } from '@playwright/test'

import { ADMIN, COADMIN, resetData, STUDENT, test } from './helpers.ts'

test.beforeEach(({ request }) => resetData(request))

test('admin changes reach open pages of learners and visitors without a reload', async ({
  open,
}) => {
  const learner = await open(STUDENT)
  const visitor = await open()
  const admin = await open(ADMIN, '/admin/site?tab=announcement')

  await admin.getByLabel('Message').fill('Maintenance tonight at 11 pm')
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(admin.getByText('Announcement is live.')).toBeVisible()
  for (const page of [learner, visitor]) {
    await expect(page.getByText('Maintenance tonight at 11 pm')).toBeVisible({ timeout: 25_000 })
  }

  await admin.goto('/admin/site?tab=brand')
  await admin.getByLabel('Site name').fill('Changed Academy')
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(learner.getByRole('banner')).toContainText('Changed Academy', { timeout: 25_000 })
})

test('a change by another admin does not wipe what an admin is typing', async ({ open }) => {
  const writer = await open(ADMIN, '/admin/courses')
  await writer.getByText('Python for Absolute Beginners').first().click()
  await writer.getByLabel('Short description').fill('Half-written sentence')

  const other = await open(COADMIN, '/admin/site?tab=announcement')
  const refreshed = writer.waitForResponse(/\/api\/v1\/bootstrap$/, { timeout: 25_000 })
  await other.getByLabel('Message').fill('New batch starts Monday')
  await other.getByRole('button', { name: 'Save', exact: true }).click()
  await refreshed
  await writer.waitForTimeout(500)
  await expect(writer.getByLabel('Short description')).toHaveValue('Half-written sentence')
})

test('ten social profiles can be added and all show in the footer', async ({ open }) => {
  const admin = await open(ADMIN, '/admin/site?tab=footer')
  const add = admin.getByRole('button', { name: 'Add profile' })
  while (await add.isEnabled()) await add.click()
  const addresses = admin.getByLabel('Profile address (https://…)')
  await expect(addresses).toHaveCount(10)
  for (let i = 0; i < 10; i++) await addresses.nth(i).fill(`https://example.com/profile-${i}`)
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(admin.getByText('Footer saved.')).toBeVisible()

  const visitor = await open()
  const footer = visitor.getByRole('contentinfo')
  await expect(footer.locator('a[href^="https://example.com/profile-"]')).toHaveCount(10)
})

test('WhatsApp chat: answers, hands over, and follows the admin settings', async ({ open }) => {
  const visitor = await open()
  await visitor.setViewportSize({ width: 320, height: 640 })
  await visitor.getByRole('button', { name: 'Open WhatsApp chat' }).click()
  const chat = visitor.getByRole('dialog', { name: 'Chat with us' })
  await chat.getByRole('button', { name: 'How do I buy a course?' }).click()
  await expect(chat.getByText(/choose a plan and pay online/)).toBeVisible()
  await expect(chat.getByRole('link', { name: 'Chat on WhatsApp' })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\/919845000000\?text=/,
  )
  const overflow = await visitor.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBe(0)
  // A visitor was not sent to the login page.
  await expect(visitor).toHaveURL('/')
  const box = await visitor.getByRole('button', { name: 'Hide chat' }).boundingBox()
  expect(box && box.x + box.width).toBeGreaterThan(290)
  await visitor.keyboard.press('Escape')
  await expect(chat).toBeHidden()

  const admin = await open(ADMIN, '/admin/site?tab=chat')
  await admin.getByLabel('WhatsApp number (with +91)').fill('9876543210')
  await admin.getByLabel('Window title').fill('Ask our team')
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(admin.getByText('WhatsApp chat is live on every page.')).toBeVisible()
  await visitor.reload()
  await visitor.getByRole('button', { name: 'Open WhatsApp chat' }).click()
  await expect(
    visitor.getByRole('dialog', { name: 'Ask our team' }).getByRole('link'),
  ).toHaveAttribute('href', /wa\.me\/919876543210/)

  await admin.getByLabel('Show the chat button').uncheck()
  await admin.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(visitor.getByRole('button', { name: 'Hide chat' })).toBeHidden({ timeout: 25_000 })
})
