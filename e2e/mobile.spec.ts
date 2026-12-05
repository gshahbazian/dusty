import { expect, test, type Locator, type Page } from '@playwright/test'

import {
  articleList,
  articleRow,
  FEEDS,
  feedFor,
  heading,
  subscribe,
  unsubscribe,
} from '~/e2e/helpers'

test.use({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
})

const article = (page: Page) => page.getByRole('article', { name: 'Article' })

const tapRow = (page: Page, title: string) =>
  articleRow(page, title).getByRole('button').first().tap()

test('reading by touch: open, next, previous, mark unread, back', async ({
  page,
}) => {
  const feed = feedFor('phone', 4)
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('4 unread')

  await tapRow(page, 'Generated 3')
  await expect(article(page).getByRole('heading')).toHaveText('Generated 3')
  await expect(
    page.getByRole('complementary', { name: 'Articles' })
  ).toBeHidden()

  const back = page.getByRole('button', { name: 'Back to the list' })
  const box = await back.boundingBox()

  expect(box?.y ?? 0).toBeGreaterThan(844 - 80)

  await page.getByRole('button', { name: 'Next article' }).tap()
  await expect(article(page).getByRole('heading')).toHaveText('Generated 2')
  await page.getByRole('button', { name: 'Previous article' }).tap()
  await page.getByRole('button', { name: 'Previous article' }).tap()
  await expect(article(page).getByRole('heading')).toHaveText('Generated 4')
  await expect(
    page.getByRole('button', { name: 'Previous article' })
  ).toBeDisabled()

  await page.getByRole('button', { name: 'Mark unread' }).tap()
  await expect(page.getByRole('button', { name: 'Mark unread' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Mark read' })).toBeVisible()
  await back.tap()
  await expect(article(page)).toHaveCount(0)
  await expect(heading(page)).toContainText('2 unread')

  await unsubscribe(page, feed)
})

test('back from an article, its row has the cursor at the top of the list', async ({
  page,
}) => {
  const feed = feedFor('phone-back', 30)
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('30 unread')

  await page.evaluate(
    'document.querySelector(\'[aria-label="Unread articles"]\').parentElement.scrollTo({ top: 2000 })'
  )
  await expect(articleRow(page, 'Generated 12')).toBeVisible()
  await tapRow(page, 'Generated 12')
  await expect(article(page).getByRole('heading')).toHaveText('Generated 12')

  await page.getByRole('button', { name: 'Next article' }).tap()
  await expect(article(page).getByRole('heading')).toHaveText('Generated 11')
  await page.getByRole('button', { name: 'Back to the list' }).tap()
  await expect(article(page)).toHaveCount(0)

  const row = articleRow(page, 'Generated 11')

  await expect(row).toHaveAttribute('data-cursor', 'true')

  const list = await articleList(page).locator('..').boundingBox()

  await expect(async () => {
    const box = await row.boundingBox()

    expect(Math.abs((box?.y ?? 0) - (list?.y ?? 0))).toBeLessThanOrEqual(2)
  }).toPass({ timeout: 3000 })

  await unsubscribe(page, feed)
})

test('mark all above takes two taps, and says how many', async ({ page }) => {
  const feed = feedFor('phone-above', 4)
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('4 unread')

  const row = articleRow(page, 'Generated 2')

  await row
    .getByRole('button', { name: 'Mark all above Generated 2 as read' })
    .tap()

  const confirm = row.getByRole('button', {
    name: 'Confirm: mark 2 articles above Generated 2 as read',
  })

  await expect(confirm).toHaveText('Mark 2 above?')
  await expect(heading(page)).toContainText('4 unread')

  await confirm.tap()
  await expect(page.getByText('Marked 2 articles above as read.')).toBeVisible()
  await expect(heading(page)).toContainText('2 unread')
  await page.getByRole('button', { name: 'Undo' }).tap()
  await expect(heading(page)).toContainText('4 unread')

  await row
    .getByRole('button', { name: 'Mark all above Generated 2 as read' })
    .tap()
  await expect(confirm).toBeVisible()
  await expect(confirm).toHaveCount(0, { timeout: 6000 })
  await expect(heading(page)).toContainText('4 unread')

  const askAbove = (title: string) =>
    articleRow(page, title)
      .getByRole('button', { name: `Mark all above ${title} as read` })
      .tap()

  const asking = articleList(page).getByRole('button', { name: /^Confirm/ })

  await askAbove('Generated 2')
  await askAbove('Generated 1')
  await expect(asking).toHaveText(['Mark 3 above?'])
  await articleRow(page, 'Generated 4')
    .getByRole('button', { name: 'Mark Generated 4 read' })
    .tap()
  await expect(heading(page)).toContainText('3 unread')
  await expect(asking).toHaveCount(0)

  await unsubscribe(page, feed)
})

test('tap targets are at least 44 px tall', async ({ page }) => {
  const feed = feedFor('phone-targets', 3)
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('3 unread')
  expect(await page.evaluate("matchMedia('(pointer: coarse)').matches")).toBe(
    true
  )

  const tooSmall = async () => {
    const small: string[] = []

    const check = async (targets: Locator, minimum: number) => {
      for (const target of await targets.filter({ visible: true }).all()) {
        const box = await target.boundingBox()

        if (box !== null && box.height < minimum) {
          small.push(`${(await target.textContent())?.trim()}: ${box.height}`)
        }
      }
    }

    await check(
      page
        .locator(
          'button:not([data-list-header] *), select:not([data-list-header] *)'
        )
        .or(page.getByRole('banner').getByRole('link')),
      44
    )
    await check(
      page.locator('[data-list-header] button, [data-list-header] select'),
      36
    )

    return small
  }

  expect(await tooSmall()).toEqual([])

  await tapRow(page, 'Generated 2')
  await expect(article(page).getByRole('heading')).toHaveText('Generated 2')
  expect(await tooSmall()).toEqual([])

  await unsubscribe(page, feed)
})

test('settings controls are at least 44 px tall', async ({ page }) => {
  await page.goto('/settings')
  await expect(
    page.getByRole('heading', { name: 'Subscriptions' })
  ).toBeAttached()

  const small: string[] = []

  for (const target of await page
    .locator('button, select')
    .or(
      page
        .getByRole('navigation', { name: 'Settings sections' })
        .getByRole('link')
    )
    .filter({ visible: true })
    .all()) {
    const box = await target.boundingBox()

    if (box !== null && box.height < 44) {
      small.push(`${(await target.textContent())?.trim()}: ${box.height}`)
    }
  }

  expect(small).toEqual([])
})

test('on a skinny screen the settings nav scrolls, not the page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 280, height: 640 })
  await page.goto('/settings/import')

  const nav = page.getByRole('navigation', { name: 'Settings sections' })

  await expect(nav).toBeVisible()
  expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(280)
  expect(
    await page.evaluate(
      `(() => { const nav = document.querySelector('nav[aria-label="Settings sections"]'); return nav.scrollWidth > nav.clientWidth })()`
    )
  ).toBe(true)
})

test('a wide article never scrolls the page sideways', async ({ page }) => {
  const url = `${FEEDS}/wide.xml?run=${Date.now().toString(36)}`

  await page.goto('/settings')
  await page.getByLabel('Add a feed').fill(url)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByText(/^Added Wide content/)).toBeVisible()

  const row = page
    .getByRole('list', { name: 'Subscriptions' })
    .getByRole('listitem')
    .filter({ has: page.getByText(url, { exact: true }) })

  const feedId = (await row.getAttribute('id'))?.replace('feed-', '')

  await page.goto(`/feeds/${feedId}`)
  await tapRow(page, 'Too wide for a phone')
  await expect(article(page).getByRole('heading')).toHaveText(
    'Too wide for a phone'
  )

  expect(await page.evaluate('document.documentElement.scrollWidth')).toBe(390)
  expect(
    (
      await article(page)
        .getByRole('img', { name: 'Huge picture' })
        .boundingBox()
    )?.width ?? 0
  ).toBeLessThanOrEqual(390)

  await page.goto('/settings')
  await row.getByRole('button', { name: /^Remove / }).click()
  await row.getByRole('button', { name: /^Remove .*\?$/ }).click()
  await expect(row).toHaveCount(0)
})

test('it can be added to the home screen', async ({ page, request }) => {
  await page.goto('/')
  await expect(articleList(page)).toBeAttached()

  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute(
    'crossorigin',
    'use-credentials'
  )

  const manifest = await (await request.get('/manifest.webmanifest')).json()

  expect(manifest).toMatchObject({
    name: 'Dusty',
    display: 'standalone',
    start_url: '/',
  })

  for (const icon of [
    '/icon-192.png',
    '/icon-512.png',
    '/icon-maskable-512.png',
    '/apple-touch-icon.png',
    '/logo.svg',
  ]) {
    const response = await request.get(icon)

    expect(response.status(), icon).toBe(200)
  }

  await expect(
    page.locator('meta[name="apple-mobile-web-app-capable"]')
  ).toHaveAttribute('content', 'yes')

  const themeColor = page.locator('meta[name="theme-color"]')

  await expect(themeColor).toHaveCount(2)
  await expect(
    themeColor.and(page.locator('[media="(prefers-color-scheme: light)"]'))
  ).toHaveAttribute('content', '#ffffff')
  await expect(
    themeColor.and(page.locator('[media="(prefers-color-scheme: dark)"]'))
  ).toHaveAttribute('content', '#0c0a09')
})
