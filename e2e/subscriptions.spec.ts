import { expect, test, type Page } from '@playwright/test'

import { DEV_FEEDS_PORT } from '~/infra/dev'

const run = Date.now().toString(36)
const FEEDS = `http://localhost:${DEV_FEEDS_PORT}`
const feedUrl = (path: string) => `${FEEDS}/${path}?run=${run}`

const addFeed = async (page: Page, url: string) => {
  await page.getByLabel('Add a feed').fill(url)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
}

const row = (page: Page, url: string) =>
  page
    .getByRole('list', { name: 'Subscriptions' })
    .getByRole('listitem')
    .filter({ has: page.getByText(url, { exact: true }) })

const remove = async (page: Page, url: string) => {
  await row(page, url).getByRole('button', { name: 'Remove' }).click()
  await row(page, url)
    .getByRole('button', { name: /^Remove .*\?$/ })
    .click()
  await expect(row(page, url)).toHaveCount(0)
}

test('add, refuse, rename and remove feeds', async ({ page }) => {
  const rss = feedUrl('rss.xml')

  await page.goto('/settings')
  await expect(
    page.getByRole('heading', { name: 'Subscriptions' })
  ).toBeAttached()

  await addFeed(page, rss)
  await expect(
    page.getByText('Added Example RSS with 3 articles.')
  ).toBeVisible()
  await expect(row(page, rss)).toContainText(/Last synced:\s*just now/)
  await expect(
    row(page, rss).getByRole('link', { name: 'Example RSS' })
  ).toHaveAttribute('href', 'https://rss.example.com/')

  await addFeed(page, rss)
  await expect(
    page.getByText('Already subscribed as Example RSS.')
  ).toBeVisible()
  await page.getByRole('button', { name: 'Show it' }).click()

  await addFeed(page, feedUrl('status/404'))
  await expect(
    page.getByText("Couldn't add that: 404 not found.")
  ).toBeVisible()
  await addFeed(page, feedUrl('html'))
  await expect(
    page.getByText("Couldn't add that: no feed found at this address.")
  ).toBeVisible()

  await row(page, rss).getByRole('button', { name: 'Rename' }).click()
  await page.keyboard.type('Never saved')
  await page.keyboard.press('Escape')
  await expect(row(page, rss).getByLabel(/New name for/)).toHaveCount(0)
  await expect(row(page, rss)).not.toContainText('Never saved')

  await row(page, rss).getByRole('button', { name: 'Rename' }).click()
  await expect(row(page, rss).getByLabel(/New name for/)).toBeFocused()
  await page.keyboard.type(`My RSS ${run}`)
  await row(page, rss).getByRole('button', { name: 'Save' }).click()
  await expect(row(page, rss)).toContainText(`My RSS ${run}`)
  await expect(row(page, rss)).toContainText(
    'The feed calls itself Example RSS'
  )

  await row(page, rss).getByRole('button', { name: 'Remove' }).click()
  await expect(
    row(page, rss).getByRole('button', {
      name: `Remove My RSS ${run} and its 3 unread articles?`,
    })
  ).toBeVisible()
  await row(page, rss).getByRole('button', { name: 'Keep it' }).click()
  await remove(page, rss)
})

test("a site's home page leads to its feed", async ({ page }) => {
  const advertised = `${FEEDS}/rss.xml`

  await page.goto('/settings')
  await expect(
    page.getByRole('heading', { name: 'Subscriptions' })
  ).toBeAttached()
  const alreadyThere = (await row(page, advertised).count()) > 0

  await addFeed(page, `${FEEDS}/site.html?run=${run}`)

  if (alreadyThere) {
    await expect(page.getByText(/^Already subscribed as .+\.$/)).toBeVisible()
    await expect(row(page, advertised)).toHaveCount(1)

    return
  }

  await expect(
    page.getByText('Added Example RSS with 3 articles.')
  ).toBeVisible()
  await expect(row(page, advertised)).toHaveCount(1)
  await remove(page, advertised)
})

test('import from an OPML file', async ({ page }) => {
  const atom = feedUrl('atom.xml')
  const json = feedUrl('feed.json')
  const broken = `${feedUrl('status/404')}&from=opml`

  const opml = `<?xml version="1.0"?>
<opml version="2.0"><head><title>Old reader</title></head><body>
  <outline text="Folder">
    <outline type="rss" text="Atom from my old reader" xmlUrl="${atom}"/>
    <outline type="rss" text="JSON" xmlUrl="${json}"/>
  </outline>
  <outline type="rss" text="Broken" xmlUrl="${broken.replaceAll('&', '&amp;')}"/>
  <outline type="rss" text="Atom again" xmlUrl="${atom}"/>
  <outline type="rss" text="Old FTP feed" xmlUrl="ftp://files.example.com/feed.xml"/>
</body></opml>`

  await page.goto('/settings/import')
  await page.getByLabel('Choose an OPML file').setInputFiles({
    name: 'subscriptions.opml',
    mimeType: 'text/xml',
    // oxlint-disable-next-line typescript/no-unsafe-call
    buffer: Buffer.from(opml),
  })

  const results = (name: string) =>
    page.getByRole('list', { name }).getByRole('listitem')

  await expect(results('To import')).toHaveText([
    'Atom from my old reader',
    'JSON',
    'Broken',
  ])
  await expect(results('Skipped')).toHaveText([
    'Atom again: listed twice in this file',
    'Old FTP feed: not a web address',
  ])
  await page.getByRole('button', { name: 'Import 3 feeds' }).click()

  await expect(results('Added')).toHaveText(['Atom from my old reader', 'JSON'])
  await expect(results('Skipped')).toHaveText([
    'Atom again: listed twice in this file',
    'Old FTP feed: not a web address',
  ])
  await expect(results('Failed')).toHaveText(['Broken: 404 not found'])

  await page
    .getByRole('navigation', { name: 'Settings sections' })
    .getByRole('link', { name: 'Subscriptions' })
    .click()
  await expect(row(page, broken)).toContainText('Broken')
  await expect(row(page, broken)).toContainText(
    'Last fetch failed: 404 not found'
  )

  await expect(row(page, atom)).toContainText('Atom from my old reader')
  await row(page, atom).getByRole('button', { name: 'Remove' }).click()
  await expect(
    row(page, atom).getByRole('button', {
      name: 'Remove Atom from my old reader?',
      exact: true,
    })
  ).toBeVisible()
  await row(page, atom).getByRole('button', { name: 'Keep it' }).click()

  await remove(page, atom)
  await remove(page, json)
  await remove(page, broken)
})

test('junk in the URL falls back to the default view', async ({ page }) => {
  await page.goto('/settings?sort=bogus&attention=maybe')
  await expect(page.getByRole('button', { name: 'Sort: Name' })).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Filter: All feeds' })
  ).toBeVisible()
  await expect(page).toHaveURL(/\/settings$/)

  await page.goto('/settings?sort=latest&attention=maybe')
  await expect(
    page.getByRole('button', { name: 'Sort: Last article' })
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Filter: All feeds' })
  ).toBeVisible()
})

test('filter and sort from their menus', async ({ page }) => {
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Filter: All feeds' }).click()
  await page.getByRole('menuitemradio', { name: 'Needs attention' }).click()
  await expect(page).toHaveURL(/attention=true/)
  await expect(
    page.getByRole('button', { name: 'Filter: Needs attention' })
  ).toBeVisible()

  await page.getByRole('button', { name: 'Sort: Name' }).click()
  await page.getByRole('menuitemradio', { name: 'Problems first' }).click()
  await expect(page).toHaveURL(/sort=attention/)
  await expect(page).toHaveURL(/attention=true/)
})
