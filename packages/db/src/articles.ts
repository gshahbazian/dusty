import { sql } from 'drizzle-orm'

import type { Db } from '#/client'

export interface ArticleRow {
  readonly id: number
  readonly feedId: number
  readonly feedTitle: string
  readonly title: string | null
  readonly url: string | null
  readonly excerpt: string | null
  readonly publishedAt: number
  readonly readAt: number | null
}

export type ListShow = 'unread' | 'all'

const FEED_TITLE = sql`coalesce(feeds.custom_title, feeds.title, feeds.url)`

const ROW_COLUMNS = sql`articles.id as id, articles.feed_id as feedId,
  ${FEED_TITLE} as feedTitle, articles.title as title, articles.url as url,
  articles.excerpt as excerpt, articles.published_at as publishedAt,
  articles.read_at as readAt`

export const LIST_LIMIT = 5000

export const listArticles = (
  db: Db,
  options: {
    readonly feedId: number | null
    readonly seenBy: number
    readonly show?: ListShow
    readonly limit?: number
  }
): Promise<ArticleRow[]> => {
  const limit = options.limit ?? LIST_LIMIT

  if (options.feedId === null) {
    return db.all<ArticleRow>(sql`
      select ${ROW_COLUMNS}
      from articles join feeds on feeds.id = articles.feed_id
      where articles.read_at is null
        and articles.first_seen_at <= ${options.seenBy}
      order by articles.published_at asc, articles.id asc
      limit ${limit}
    `)
  }

  const unreadOnly =
    options.show === 'all' ? sql`` : sql`and articles.read_at is null`

  return db.all<ArticleRow>(sql`
    select ${ROW_COLUMNS}
    from articles join feeds on feeds.id = articles.feed_id
    where articles.feed_id = ${options.feedId} ${unreadOnly}
      and articles.first_seen_at <= ${options.seenBy}
    order by articles.published_at desc, articles.id desc
    limit ${limit}
  `)
}

export const hasArticlesSince = async (
  db: Db,
  options: { readonly feedId: number | null; readonly after: number }
): Promise<boolean> => {
  const inFeed =
    options.feedId === null ? sql`` : sql`and feed_id = ${options.feedId}`

  const rows = await db.all<{ found: number }>(sql`
    select 1 as found from articles
    where first_seen_at > ${options.after} ${inFeed}
    limit 1
  `)

  return rows.length > 0
}

export interface FeedCount {
  readonly feedId: number
  readonly title: string
  readonly unread: number
}

export const unreadCounts = (
  db: Db,
  options: { readonly seenBy: number }
): Promise<FeedCount[]> =>
  db.all<FeedCount>(sql`
    select feeds.id as feedId, ${FEED_TITLE} as title,
      count(articles.id) as unread
    from feeds
    left join articles
      on articles.feed_id = feeds.id and articles.read_at is null
        and articles.first_seen_at <= ${options.seenBy}
    group by feeds.id
    order by lower(${FEED_TITLE}), feeds.id
  `)

export interface Article extends ArticleRow {
  readonly author: string | null
  readonly html: string | null
  readonly siteUrl: string | null
}

export const getArticle = async (
  db: Db,
  articleId: number
): Promise<Article | null> => {
  const [article] = await db.all<Article>(sql`
    select articles.id as id, articles.feed_id as feedId,
      ${FEED_TITLE} as feedTitle, articles.title as title,
      articles.url as url, articles.excerpt as excerpt,
      articles.published_at as publishedAt, articles.author as author,
      article_content.html as html, articles.read_at as readAt,
      feeds.site_url as siteUrl
    from articles
    join feeds on feeds.id = articles.feed_id
    left join article_content on article_content.article_id = articles.id
    where articles.id = ${articleId}
  `)

  return article ?? null
}

export interface MarkRead {
  readonly ids: readonly number[]
  readonly snapshotAt: number | null
  readonly actionId: string
  readonly now: number
}

export const markRead = async (db: Db, mark: MarkRead): Promise<number[]> => {
  const rows = await db.all<{ id: number }>(sql`
    update articles set read_at = ${mark.now}, read_action_id = ${mark.actionId}
    where id in (select value from json_each(${JSON.stringify(mark.ids)}))
      and read_at is null
      and (${mark.snapshotAt} is null or first_seen_at <= ${mark.snapshotAt})
    returning id
  `)

  return rows.map((row) => row.id)
}

export const markUnread = async (
  db: Db,
  articleId: number
): Promise<boolean> => {
  const rows = await db.all<{ id: number }>(sql`
    update articles set read_at = null, read_action_id = null
    where id = ${articleId} and read_at is not null
    returning id
  `)

  return rows.length > 0
}

export const undoMarkRead = async (
  db: Db,
  actionId: string
): Promise<number[]> => {
  const rows = await db.all<{ id: number }>(sql`
    update articles set read_at = null, read_action_id = null
    where read_action_id = ${actionId}
    returning id
  `)

  return rows.map((row) => row.id)
}
