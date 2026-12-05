import { eq, sql } from 'drizzle-orm'

import type { Db } from '#/client'
import { feedHealthSql, type FeedHealth, type HealthOptions } from '#/health'
import { feeds } from '#/schema'

export interface FeedRef {
  readonly id: number
  readonly title: string
  readonly url: string
}

const displayTitle = sql<string>`coalesce(${feeds.customTitle}, ${feeds.title}, ${feeds.url})`

export const findFeedByUrl = async (
  db: Db,
  url: string
): Promise<FeedRef | null> => {
  const [row] = await db
    .select({ id: feeds.id, title: displayTitle, url: feeds.url })
    .from(feeds)
    .where(eq(feeds.url, url))

  return row ?? null
}

export const insertFeed = async (
  db: Db,
  feed: {
    readonly url: string
    readonly customTitle: string | null
    readonly now: number
  }
): Promise<number | null> => {
  const [row] = await db
    .insert(feeds)
    .values({
      url: feed.url,
      customTitle: feed.customTitle,
      createdAt: feed.now,
    })
    .onConflictDoNothing({ target: feeds.url })
    .returning({ id: feeds.id })

  return row?.id ?? null
}

export const renameFeed = async (
  db: Db,
  feedId: number,
  title: string | null
): Promise<{ readonly renamed: boolean }> => {
  const trimmed = title?.trim() ?? ''

  const rows = await db
    .update(feeds)
    .set({ customTitle: trimmed === '' ? null : trimmed })
    .where(eq(feeds.id, feedId))
    .returning({ id: feeds.id })

  return { renamed: rows.length > 0 }
}

export const removeFeed = async (
  db: Db,
  feedId: number
): Promise<{ readonly removed: boolean }> => {
  const rows = await db
    .delete(feeds)
    .where(eq(feeds.id, feedId))
    .returning({ id: feeds.id })

  return { removed: rows.length > 0 }
}

export interface Subscription {
  readonly id: number
  readonly url: string
  readonly title: string
  readonly feedTitle: string | null
  readonly customTitle: string | null
  readonly siteUrl: string | null
  readonly unread: number
  readonly health: FeedHealth
  readonly createdAt: number
  readonly lastPublishedAt: number | null
  readonly lastSuccessAt: number | null
  readonly lastFetchedAt: number | null
  readonly firstFailureAt: number | null
  readonly consecutiveFailures: number
  readonly lastError: string | null
}

export const listSubscriptions = (
  db: Db,
  health: HealthOptions
): Promise<Subscription[]> =>
  db.all<Subscription>(sql`
    select
      feeds.id as id,
      feeds.url as url,
      coalesce(feeds.custom_title, feeds.title, feeds.url) as title,
      feeds.title as feedTitle,
      feeds.custom_title as customTitle,
      feeds.site_url as siteUrl,
      (
        select count(*) from articles
        where articles.feed_id = feeds.id and articles.read_at is null
      ) as unread,
      ${feedHealthSql(health)} as health,
      feeds.created_at as createdAt,
      feeds.last_published_at as lastPublishedAt,
      feeds.last_success_at as lastSuccessAt,
      feeds.last_fetched_at as lastFetchedAt,
      feeds.first_failure_at as firstFailureAt,
      feeds.consecutive_failures as consecutiveFailures,
      feeds.last_error as lastError
    from feeds
    order by lower(coalesce(feeds.custom_title, feeds.title, feeds.url)), feeds.id
  `)
