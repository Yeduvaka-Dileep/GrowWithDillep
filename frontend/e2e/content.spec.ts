import { expect } from '@playwright/test'

import { ADMIN, MEMBER, resetData, STUDENT, test } from './helpers.ts'

const VIDEO = 'dQw4w9WgXcQ'

test.beforeAll(({ request }) => resetData(request))

test('a free resource needs no particular field, but not all may be empty', async ({ open }) => {
  const admin = await open(ADMIN, '/admin/free-resources/new')
  const create = admin.getByRole('button', { name: 'Create free resource' })
  await create.click()
  await expect(admin.getByText(/^All fields are empty\./)).toBeVisible()
  await expect(admin).toHaveURL(/free-resources\/new$/)

  await admin.getByLabel('Short description').fill('Maths formulas on one page')
  await create.click()
  await admin.waitForURL(/\/admin\/free-resources\/crs_/)
  await expect(admin.getByRole('heading', { name: 'Edit free resource' })).toBeVisible()
  await expect(admin.getByLabel('Title', { exact: true })).toHaveValue('Maths formulas on one page')
  await expect(admin.getByLabel('Web address')).toHaveValue('maths-formulas-on-one-page')

  // Emptying everything again is refused as well.
  for (const label of ['Short description', 'Web address']) await admin.getByLabel(label).fill('')
  await admin.getByLabel('Title', { exact: true }).fill('')
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await expect(admin.getByText(/^All fields are empty\./)).toBeVisible()
})

test('a YouTube link becomes a playing video for learners', async ({ open }) => {
  const admin = await open(ADMIN, '/admin/free-resources/new')
  await admin.getByLabel('YouTube link').fill('https://vimeo.com/1')
  await admin.getByRole('button', { name: 'Create free resource' }).click()
  await expect(admin.getByText(/Paste a link to one YouTube video/)).toBeVisible()

  await admin.getByLabel('YouTube link').fill(`https://youtu.be/${VIDEO}?si=share`)
  await expect(admin.locator('iframe')).toHaveAttribute('src', new RegExp(`/embed/${VIDEO}`))
  await admin.getByLabel('Lesson title').fill('Percentages in 10 minutes')
  await admin.getByRole('combobox', { name: 'Status' }).click()
  await admin.getByRole('option', { name: /Published/ }).click()
  await admin.getByRole('button', { name: 'Create free resource' }).click()
  await admin.waitForURL(/\/admin\/free-resources\/crs_/)
  await expect(admin.getByLabel('YouTube link')).toHaveValue(new RegExp(VIDEO))

  const learner = await open(STUDENT, '/learn/percentages-in-10-minutes')
  const player = learner.locator('iframe[title="Percentages in 10 minutes"]')
  await expect(player).toHaveAttribute('src', new RegExp(`youtube-nocookie.com/embed/${VIDEO}`))
  await expect(player).toHaveAttribute('referrerpolicy', 'strict-origin-when-cross-origin')
  const box = await player.boundingBox()
  expect(box?.height).toBeGreaterThan(200)
  await expect(learner.getByRole('button', { name: /^Download/ })).toHaveCount(0)
})

test('an existing paid course plays a YouTube lesson for staff and hides the link', async ({
  open,
  request,
}) => {
  const admin = await open(ADMIN, '/admin/courses')
  await admin.getByText('Python for Absolute Beginners').first().click()
  await admin.waitForURL(/\/admin\/courses\/crs_/)
  await admin.getByRole('button', { name: 'Add lesson' }).first().click()
  const lesson = admin.getByRole('listitem', { name: /^Lesson \d+ of/ }).filter({
    has: admin.getByLabel('YouTube link'),
  })
  await lesson.last().getByLabel('Lesson title').fill('Bonus video')
  await lesson.last().getByLabel('YouTube link').fill(`https://www.youtube.com/watch?v=${VIDEO}`)
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await expect(admin.getByText(/^Saved “Python/)).toBeVisible()
  const everyone = await (await request.get('/api/v1/bootstrap')).text()
  expect(everyone).toContain('Bonus video')
  expect(everyone).not.toContain(VIDEO)
})

test('a learner without the course opens its free previews, and nothing else', async ({ open }) => {
  const admin = await open(ADMIN, '/admin/courses')
  await admin.getByText('Python for Absolute Beginners').first().click()
  await admin.waitForURL(/\/admin\/courses\/crs_/)
  await admin.getByRole('button', { name: 'Add lesson' }).last().click()
  const lesson = admin.getByRole('listitem', { name: /^Lesson \d+ of/ }).last()
  await lesson.getByLabel('Lesson title').fill('Peek inside')
  await lesson.getByLabel('YouTube link').fill(`https://youtu.be/${VIDEO}`)
  await lesson.getByRole('switch', { name: 'Free preview' }).check()
  await admin.getByRole('button', { name: 'Save changes' }).click()
  await expect(admin.getByText(/^Saved “Python/)).toBeVisible()

  const page = '/courses/python-for-absolute-beginners'
  const learner = await open(MEMBER, page)
  await expect(learner.getByRole('link', { name: 'Functions', exact: true })).toHaveCount(0)
  const row = learner.getByRole('listitem').filter({ hasText: 'Peek inside' })
  // Clicking the word "Preview" works too, not only the title.
  await row.getByText('Preview').click({ force: true })
  await learner.waitForURL(/\/learn\/python-for-absolute-beginners\?lesson=/)
  await expect(learner.locator('iframe[title="Peek inside"]')).toHaveAttribute(
    'src',
    new RegExp(VIDEO),
  )
  await learner.goto(page)
  await learner.getByRole('link', { name: 'Open free preview' }).click()
  await learner.waitForURL(/\/learn\//)
  await expect(learner.getByText('This lesson is locked')).toHaveCount(0)
})

test('official exam sites open in a new tab', async ({ open }) => {
  const learner = await open(STUDENT, '/exams')
  await learner.context().route(/^https:\/\//, (route) => route.fulfill({ body: 'official site' }))
  const link = learner.getByRole('link', { name: 'Official site' }).first()
  const [tab] = await Promise.all([learner.context().waitForEvent('page'), link.click()])
  expect(tab.url()).toMatch(/^https:\/\//)
  await expect(learner).toHaveURL(/exams$/)
  expect(learner.context().pages()).toHaveLength(2)
})

test('the dashboard no longer shows the total spent', async ({ open }) => {
  const learner = await open(STUDENT, '/account')
  await expect(learner.getByText('Active courses')).toBeVisible()
  await expect(learner.getByText('Total spent')).toHaveCount(0)
  await learner.goto('/account/orders')
  await expect(learner.getByText('Saved with offers')).toBeVisible()
  await expect(learner.getByText('Total spent')).toHaveCount(0)
})
