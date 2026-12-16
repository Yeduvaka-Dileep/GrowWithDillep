import {
  expect,
  test as base,
  type APIRequestContext,
  type BrowserContext,
  type Page,
} from '@playwright/test'

export const ADMIN = { email: 'admin@demo.in', password: 'Admin@1234' }
export const COADMIN = { email: 'coadmin@demo.in', password: 'Admin@1234' }
export const STUDENT = { email: 'student@demo.in', password: 'Demo@1234' }
/** A learner without purchases. */
export const MEMBER = { email: 'member@demo.in', password: 'Demo@1234' }

type Account = { email: string; password: string }

/** Back to the demo data. */
export async function resetData(request: APIRequestContext) {
  expect((await request.post('/api/v1/test/reset')).ok()).toBe(true)
}

/** Who the pretend Google signs in next. */
export async function googlePerson(request: APIRequestContext, email: string, name: string) {
  expect((await request.post('/api/v1/test/google', { data: { email, name } })).ok()).toBe(true)
}

export async function logIn(page: Page, account: Account, next = '/') {
  await page.goto(`/login?next=${encodeURIComponent(next)}`)
  await page.getByLabel(/^Email/).fill(account.email)
  await page.getByLabel(/^Password/).fill(account.password)
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL((url) => url.pathname + url.search === next)
}

type Open = (account?: Account, next?: string) => Promise<Page>

/** `open(account, page)`: a separate browser with its own cookies, signed in. Closed after the test. */
export const test = base.extend<{ open: Open }>({
  open: async ({ browser }, provide) => {
    const contexts: BrowserContext[] = []
    await provide(async (account, next) => {
      const context = await browser.newContext()
      contexts.push(context)
      // The demo pop-up offer would cover the page: marked as already seen.
      await context.addInitScript(() => localStorage.setItem('popup_seen_popup_welcome_2026', '1'))
      // YouTube itself is not part of these tests.
      await context.route('**/*youtube-nocookie.com/**', (r) => r.fulfill({ body: 'player' }))
      const page = await context.newPage()
      if (account) await logIn(page, account, next)
      else await page.goto(next ?? '/')
      return page
    })
    // Windows left open would keep asking the server for changes during the next test.
    await Promise.all(contexts.map((context) => context.close()))
  },
})
