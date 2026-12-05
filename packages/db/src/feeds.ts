import { asc, sql } from 'drizzle-orm'

import type { Db } from '#/client'
import { feeds } from '#/schema'

export type FetchErrorType =
  | 'timeout'
  | 'network'
  | 'http'
  | 'too_large'
  | 'invalid_feed'
  | 'internal'

export interface StoredItem {
  readonly itemKey: string
  readonly url: string | null
  readonly title: string | null
  readonly author: string | null
  readonly contentHtml: string | null
  readonly excerpt: string | null
  readonly publishedAt: number | null
  readonly contentHash: string
}

export interface FeedToSync {
  readonly id: number
  readonly url: string
  readonly etag: string | null
  readonly lastModified: string | null
}

export const listFeedsToSync = (db: Db): Promise<FeedToSync[]> =>
  db
    .select({
      id: feeds.id,
      url: feeds.url,
      etag: feeds.etag,
      lastModified: feeds.lastModified,
    })
    .from(feeds)
    .orderBy(sql`${feeds.lastFetchedAt} is not null`, asc(feeds.lastFetchedAt))

export interface FeedChanged {
  readonly items: readonly StoredItem[]
  readonly title: string | null
  readonly siteUrl: string | null
  readonly etag: string | null
  readonly lastModified: string | null
  readonly httpStatus: number
  readonly now: number
  readonly newArticlesRead?: boolean
}

const MAX_CHUNK_BYTES = 1_000_000

const encoder = new TextEncoder()

const jsonChunks = <T>(values: readonly T[]): [string, ...string[]] => {
  const chunks: string[] = []
  let current: string[] = []
  let size = 2

  for (const value of values) {
    const json = JSON.stringify(value)
    const bytes = encoder.encode(json).byteLength + 1

    if (current.length > 0 && size + bytes > MAX_CHUNK_BYTES) {
      chunks.push(`[${current.join(',')}]`)
      current = []
      size = 2
    }

    current.push(json)
    size += bytes
  }

  return [`[${current.join(',')}]`, ...chunks]
}

export const recordFeedChanged = async (
  db: Db,
  feedId: number,
  change: FeedChanged
): Promise<{ readonly newItems: number }> => {
  const { items, now } = change
  const newestDated = newestDate(items)

  const metadata = items.map((item) => ({
    itemKey: item.itemKey,
    url: item.url,
    title: item.title,
    author: item.author,
    excerpt: item.excerpt,
    publishedAt: item.publishedAt,
    contentHash: item.contentHash,
  }))

  const contents = items.flatMap((item) => {
    if (item.contentHtml === null) return []

    return [{ itemKey: item.itemKey, html: item.contentHtml }]
  })

  const withoutContent = items.flatMap((item) => {
    if (item.contentHtml !== null) return []

    return [item.itemKey]
  })

  const upsert = (chunk: string) =>
    db.all<{ itemKey: string; firstSeenAt: number }>(sql`
      insert into articles (
        feed_id, item_key, url, title, author, excerpt,
        published_at, first_seen_at, updated_at, content_hash, read_at
      )
      select
        ${feedId},
        json_extract(item.value, '$.itemKey'),
        json_extract(item.value, '$.url'),
        json_extract(item.value, '$.title'),
        json_extract(item.value, '$.author'),
        json_extract(item.value, '$.excerpt'),
        coalesce(json_extract(item.value, '$.publishedAt'), ${now}),
        ${now},
        ${now},
        json_extract(item.value, '$.contentHash'),
        ${change.newArticlesRead === true ? now : null}
      from json_each(${chunk}) as item
      where not exists (
        select 1 from pruned_items
        where pruned_items.feed_id = ${feedId}
          and pruned_items.item_key = json_extract(item.value, '$.itemKey')
      )
      on conflict (feed_id, item_key) do update set
        url = excluded.url,
        title = excluded.title,
        author = excluded.author,
        excerpt = excluded.excerpt,
        updated_at = excluded.updated_at,
        content_hash = excluded.content_hash
      where articles.content_hash != excluded.content_hash
      returning item_key as itemKey, first_seen_at as firstSeenAt
    `)

  const [firstChunk, ...moreChunks] = jsonChunks(metadata)
  const upserts = [upsert(firstChunk), ...moreChunks.map(upsert)] as const

  const contentWrites = jsonChunks(contents).map((chunk) =>
    db.run(sql`
      insert into article_content (article_id, html)
      select articles.id, json_extract(item.value, '$.html')
      from json_each(${chunk}) as item
      cross join articles
        on articles.feed_id = ${feedId}
        and articles.item_key = json_extract(item.value, '$.itemKey')
      where articles.updated_at = ${now}
      on conflict (article_id) do update set html = excluded.html
    `)
  )

  const contentRemovals = jsonChunks(withoutContent).map((chunk) =>
    db.run(sql`
      delete from article_content
      where article_id in (
        select id from articles
        where feed_id = ${feedId}
          and updated_at = ${now}
          and item_key in (select value from json_each(${chunk}))
      )
    `)
  )

  const seenPruned = jsonChunks(items.map((item) => item.itemKey)).map(
    (chunk) =>
      db.run(sql`
        update pruned_items set last_seen_at = ${now}
        where feed_id = ${feedId}
          and item_key in (select value from json_each(${chunk}))
      `)
  )

  const feedUpdate = db.run(sql`
    update feeds set
      title = coalesce(${change.title}, title),
      site_url = coalesce(${change.siteUrl}, site_url),
      etag = ${change.etag},
      last_modified = ${change.lastModified},
      last_fetched_at = ${now},
      last_outcome = 'ok',
      last_http_status = ${change.httpStatus},
      last_success_at = ${now},
      last_changed_at = ${now},
      last_published_at = (
        select max(published) from (
          select last_published_at as published
          union all select ${newestDated}
          union all
            select max(published_at) from articles
            where feed_id = ${feedId} and first_seen_at = ${now}
        )
      ),
      first_failure_at = null,
      consecutive_failures = 0,
      last_error = null
    where id = ${feedId}
  `)

  const results = await db.batch([
    ...upserts,
    ...contentWrites,
    ...contentRemovals,
    ...seenPruned,
    feedUpdate,
  ])

  const inserted = results
    .slice(0, upserts.length)
    .flatMap((rows) => (Array.isArray(rows) ? rows : []))

  const newItems = inserted.filter((row) => row.firstSeenAt === now).length

  return { newItems }
}

const newestDate = (items: readonly StoredItem[]): number | null => {
  const dates = items.flatMap((item) => {
    if (item.publishedAt === null) return []

    return [item.publishedAt]
  })

  if (dates.length === 0) return null

  return Math.max(...dates)
}

export const recordFeedNotModified = async (
  db: Db,
  feedId: number,
  now: number
): Promise<void> => {
  await db.batch([
    db.run(sql`
      update pruned_items set last_seen_at = ${now}
      where feed_id = ${feedId}
        and last_seen_at >= (select last_changed_at from feeds where id = ${feedId})
    `),
    db.run(sql`
      update feeds set
        last_fetched_at = ${now},
        last_outcome = 'not_modified',
        last_http_status = 304,
        last_success_at = ${now},
        first_failure_at = null,
        consecutive_failures = 0,
        last_error = null
      where id = ${feedId}
    `),
  ])
}

export interface FeedFailure {
  readonly errorType: FetchErrorType
  readonly message: string
  readonly httpStatus: number | null
  readonly now: number
}

export const recordFeedFailure = async (
  db: Db,
  feedId: number,
  failure: FeedFailure
): Promise<void> => {
  await db.run(sql`
    update feeds set
      last_fetched_at = ${failure.now},
      last_outcome = ${failure.errorType},
      last_http_status = ${failure.httpStatus},
      first_failure_at = coalesce(first_failure_at, ${failure.now}),
      consecutive_failures = consecutive_failures + 1,
      last_error = ${failure.message}
    where id = ${feedId}
  `)
}
