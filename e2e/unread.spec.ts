import { expect, test } from '@playwright/test'

import {
  AFTER_REFRESH,
  articleList,
  articleRow,
  feedFor,
  heading,
  landNewArticle,
  openArticle,
  subscribe,
  unsubscribe,
} from '~/e2e/helpers'

test('mark all above: a sync landing between load and action is never touched', async ({
  page,
  request,
}) => {
  test.slow()

  const feed = feedFor('above')
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)
  await expect(articleList(page).getByRole('listitem')).toHaveText([
    /Generated 3/,
    /Generated 2/,
    /Generated 1/,
  ])

  await landNewArticle(page, request, feed, feedId, 'Generated 4')

  await articleRow(page, 'Generated 1')
    .getByRole('button', { name: 'Mark all above Generated 1 as read' })
    .click()
  await articleRow(page, 'Generated 1')
    .getByRole('button', {
      name: 'Confirm: mark 2 articles above Generated 1 as read',
    })
    .click()
  await expect(page.getByText('Marked 2 articles above as read.')).toBeVisible()
  await expect(articleRow(page, 'Generated 3')).toContainText('(read)')
  await expect(articleRow(page, 'Generated 2')).toContainText('(read)')
  await expect(articleRow(page, 'Generated 1')).not.toContainText('(read)')
  await expect(heading(page)).toContainText('1 unread')

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByText('Undone: 2 articles unread again.')).toBeVisible()
  await expect(articleList(page)).not.toContainText('(read)')
  await expect(heading(page)).toContainText('3 unread')

  await articleRow(page, 'Generated 1')
    .getByRole('button', { name: 'Mark all above Generated 1 as read' })
    .click()
  await articleRow(page, 'Generated 1')
    .getByRole('button', {
      name: 'Confirm: mark 2 articles above Generated 1 as read',
    })
    .click()
  await expect(page.getByText('Marked 2 articles above as read.')).toBeVisible()
  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(articleList(page).getByRole('listitem')).toHaveText(
    [/Generated 4/, /Generated 1/],
    AFTER_REFRESH
  )
  await expect(heading(page)).toContainText('2 unread')

  await unsubscribe(page, feed)
})

test('open an article to read it; mark it unread again', async ({ page }) => {
  test.slow()

  const feed = feedFor('open')
  const feedId = await subscribe(page, feed)

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('3 unread')

  const before = await articleRow(page, 'Generated 1').boundingBox()

  await openArticle(page, 'Generated 2')

  const article = page.getByRole('article', { name: 'Article' })

  await expect(
    article.getByRole('heading', { name: 'Generated 2' })
  ).toBeVisible()
  await expect(article).toContainText('Item 2 of')
  await expect(
    article.getByRole('link', { name: 'Generated 2' })
  ).toHaveAttribute('href', `https://generated.example.com/${feed.id}/2`)

  await expect(
    article.getByRole('link', { name: `Generated ${feed.id}`, exact: true })
  ).toHaveAttribute('href', 'https://generated.example.com/')
  await expect(page).toHaveURL(/\?article=\d+$/)

  await expect(article.getByRole('link', { name: 'More' })).toHaveAttribute(
    'rel',
    'noopener noreferrer'
  )
  await expect(article.getByRole('img', { name: 'Picture 2' })).toHaveAttribute(
    'loading',
    'lazy'
  )
  await expect(article.getByRole('img', { name: 'Picture 2' })).toHaveAttribute(
    'referrerpolicy',
    'no-referrer'
  )

  await expect(heading(page)).toContainText('2 unread')
  await expect(articleRow(page, 'Generated 2')).toContainText('(read)')
  expect(await articleRow(page, 'Generated 1').boundingBox()).toEqual(before)

  await page.keyboard.press('m')
  await expect(heading(page)).toContainText('3 unread')
  await expect(articleRow(page, 'Generated 2')).not.toContainText('(read)')

  await page.keyboard.press('Escape')
  await expect(page).toHaveURL(new RegExp(`/feeds/${feedId}$`))
  await expect(articleList(page).getByRole('listitem')).toHaveCount(3)

  await openArticle(page, 'Generated 3')
  await expect(heading(page)).toContainText('2 unread')

  const link = page.url()

  await page.goto(link)
  await expect(articleList(page).getByRole('listitem')).toHaveCount(2)
  await expect(
    article.getByRole('heading', { name: 'Generated 3' })
  ).toBeVisible()
  await page.keyboard.press('m')
  await expect(articleRow(page, 'Generated 2')).not.toContainText('(read)')

  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(heading(page)).toContainText('3 unread', AFTER_REFRESH)

  await unsubscribe(page, feed)
})

test('right-click a row for its actions', async ({ page }) => {
  const feed = feedFor('context', 4)
  const feedId = await subscribe(page, feed)

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('4 unread')

  const menu = page.getByRole('menu')
  const item = (name: RegExp) => menu.getByRole('menuitem', { name })

  await articleRow(page, 'Generated 4').click({ button: 'right' })
  await item(/^Mark read/).click()
  await expect(heading(page)).toContainText('3 unread')

  await articleRow(page, 'Generated 2').click({ button: 'right' })
  await item(/^Mark all above as read/).click()
  await expect(heading(page)).toContainText('2 unread')

  await articleRow(page, 'Generated 4').click({ button: 'right' })
  await expect(item(/^Mark all above as read/)).toBeDisabled()

  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)

  await articleRow(page, 'Generated 1').click({ button: 'right' })
  await item(/^Open(?! page)/).click()
  await expect(
    page.getByRole('article', { name: 'Article' }).getByRole('heading')
  ).toHaveText('Generated 1')

  await articleRow(page, 'Generated 2').click({ button: 'right' })
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(page.getByRole('article', { name: 'Article' })).toBeVisible()

  await unsubscribe(page, feed)
})

test("a feed's page shows its unread articles, or all of them", async ({
  page,
}) => {
  const feed = feedFor('show-all')
  const feedId = await subscribe(page, feed)

  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('3 unread')

  const show = page.getByRole('group', { name: 'Show' })

  await articleRow(page, 'Generated 3')
    .getByRole('button', { name: 'Mark Generated 3 read' })
    .click()
  await expect(heading(page)).toContainText('2 unread')

  await show.getByRole('button', { name: 'All' }).click()
  await expect(page).toHaveURL(/\?show=all$/)
  await expect(articleList(page).getByRole('listitem')).toHaveCount(3)
  await expect(articleRow(page, 'Generated 3')).toContainText('(read)')
  await expect(heading(page)).toContainText('2 unread')

  await articleRow(page, 'Generated 3')
    .getByRole('button', { name: 'Mark Generated 3 unread' })
    .click()
  await expect(heading(page)).toContainText('3 unread')

  await show.getByRole('button', { name: 'Unread' }).click()
  await expect(page).toHaveURL(new RegExp(`/feeds/${feedId}$`))
  await expect(articleList(page).getByRole('listitem')).toHaveCount(3)

  await page.goto('/')
  await expect(show).toHaveCount(0)

  await unsubscribe(page, feed)
})

test('the feed picker lists every feed, caught up or not', async ({ page }) => {
  const feed = feedFor('caught-up', 2)
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)

  for (const title of ['Generated 2', 'Generated 1']) {
    await articleRow(page, title)
      .getByRole('button', { name: `Mark ${title} read` })
      .click()
  }

  await expect(heading(page)).toContainText('0 unread')
  await page.goto('/')

  await expect(
    page.getByRole('combobox', { name: 'Feed' }).getByRole('option', {
      name: `Generated ${feed.id}`,
      exact: true,
    })
  ).toHaveCount(1)

  await unsubscribe(page, feed)
})

test('a new list starts at its top; opening an article keeps the list where it is', async ({
  page,
}) => {
  const feed = feedFor('list-top', 30)
  const feedId = await subscribe(page, feed)

  await page.setViewportSize({ width: 1280, height: 700 })
  await page.goto(`/feeds/${feedId}`)
  await expect(heading(page)).toContainText('30 unread')

  const scroller =
    'document.querySelector(\'[aria-label="Unread articles"]\').parentElement'

  const listTop = () => page.evaluate(`${scroller}.scrollTop`)

  const scrollDown = async () => {
    await page.evaluate(`${scroller}.scrollTo({ top: 1500 })`)
    await expect.poll(listTop).toBeGreaterThan(1000)
  }

  await scrollDown()
  await page
    .getByRole('group', { name: 'Show' })
    .getByRole('button', { name: 'All' })
    .click()
  await expect(page).toHaveURL(/\?show=all$/)
  await expect.poll(listTop).toBe(0)

  await scrollDown()

  const before = await listTop()

  const middleRow = `(() => {
    const list = ${scroller}
    const y = list.getBoundingClientRect().top + list.clientHeight / 2
    const row = [...list.querySelectorAll('li')].find((li) => {
      const box = li.getBoundingClientRect()

      return box.top <= y && box.bottom >= y
    })

    return row ? row.dataset.index : 'none'
  })()`

  let middle = 'none'

  await expect
    .poll(async () => {
      middle = String(await page.evaluate(middleRow))

      return middle
    })
    .not.toBe('none')

  await articleList(page)
    .locator(`li[data-index="${middle}"]`)
    .getByRole('button')
    .first()
    .click()
  await expect(page).toHaveURL(/article=\d+/)
  await expect.poll(listTop).toBe(before)

  await scrollDown()
  await page.getByRole('combobox', { name: 'Feed' }).selectOption('')
  await expect(page).toHaveURL(/\/$/)
  await expect.poll(listTop).toBe(0)

  await unsubscribe(page, feed)
})

test('an article opened from a link keeps its read state across a refresh', async ({
  page,
}) => {
  const here = feedFor('read-here', 3)
  const there = feedFor('read-there', 3)
  const hereId = await subscribe(page, here)
  const thereId = await subscribe(page, there)

  await page.setViewportSize({ width: 1280, height: 800 })

  await page.goto(`/feeds/${thereId}`)

  const articleId = await articleRow(page, 'Generated 2').getAttribute(
    'data-article-id'
  )

  await page.goto(`/feeds/${hereId}?article=${articleId}`)
  await expect(
    page.getByRole('article', { name: 'Article' }).getByRole('heading')
  ).toHaveText('Generated 2')

  await page.keyboard.press('m')
  await expect(page.getByText('Marked read.')).toBeVisible()
  await page.getByRole('button', { name: 'Refresh' }).click()
  await expect(page.getByText('Marked read.')).toHaveCount(0)

  const written = page.waitForResponse(
    (response) =>
      response.url().includes('/_serverFn/') &&
      response.request().method() === 'POST'
  )

  await page.keyboard.press('m')
  await written
  await expect(page.getByText('Already read; nothing to change.')).toHaveCount(
    0
  )

  await page.goto(`/feeds/${thereId}`)
  await expect(heading(page)).toContainText('3 unread')

  await unsubscribe(page, here)
  await unsubscribe(page, there)
})

test('a sync after the page loaded offers its new articles', async ({
  page,
  request,
}) => {
  test.slow()

  const feed = feedFor('ready')
  const feedId = await subscribe(page, feed)

  await page.goto(`/feeds/${feedId}`)
  await expect(articleList(page).getByRole('listitem')).toHaveCount(3)
  await expect(page.getByText(/^Updated /)).toBeVisible()

  await landNewArticle(page, request, feed, feedId, 'Generated 4')

  await page.evaluate(
    "document.dispatchEvent(new Event('visibilitychange', { bubbles: true }))"
  )
  const ready = page.getByRole('button', { name: 'New articles ready' })

  await expect(ready).toBeVisible({ timeout: 10_000 })

  await expect(articleList(page).getByRole('listitem')).toHaveCount(3)

  await page.keyboard.press('R')
  await expect(articleList(page).getByRole('listitem')).toHaveText([
    /Generated 4/,
    /Generated 3/,
    /Generated 2/,
    /Generated 1/,
  ])
  await expect(ready).toHaveCount(0)
  await expect(page.getByText(/^Updated /)).toBeVisible()

  await unsubscribe(page, feed)
})
