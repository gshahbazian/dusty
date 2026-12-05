import {
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'

export const syncState = sqliteTable('sync_state', {
  id: integer('id').primaryKey(),
  runId: text('run_id'),
  lastStartedAt: integer('last_started_at').notNull(),
  leaseUntil: integer('lease_until').notNull(),
  lastFinishedAt: integer('last_finished_at'),
  lastTrigger: text('last_trigger'),
  lastOutcome: text('last_outcome'),
})

export const feeds = sqliteTable(
  'feeds',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    url: text('url').notNull(),
    title: text('title'),
    customTitle: text('custom_title'),
    siteUrl: text('site_url'),
    createdAt: integer('created_at').notNull(),

    etag: text('etag'),
    lastModified: text('last_modified'),

    lastFetchedAt: integer('last_fetched_at'),
    lastOutcome: text('last_outcome'),
    lastHttpStatus: integer('last_http_status'),
    lastSuccessAt: integer('last_success_at'),
    lastChangedAt: integer('last_changed_at'),
    lastPublishedAt: integer('last_published_at'),
    firstFailureAt: integer('first_failure_at'),
    consecutiveFailures: integer('consecutive_failures').notNull().default(0),
    lastError: text('last_error'),
  },
  (table) => [
    uniqueIndex('feeds_url_unique').on(table.url),
    index('feeds_last_fetched_at').on(table.lastFetchedAt),
  ]
)

export const articles = sqliteTable(
  'articles',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    feedId: integer('feed_id')
      .notNull()
      .references(() => feeds.id, { onDelete: 'cascade' }),
    itemKey: text('item_key').notNull(),
    url: text('url'),
    title: text('title'),
    author: text('author'),
    excerpt: text('excerpt'),
    publishedAt: integer('published_at').notNull(),
    firstSeenAt: integer('first_seen_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    contentHash: text('content_hash').notNull(),
    readAt: integer('read_at'),
    readActionId: text('read_action_id'),
  },
  (table) => [
    uniqueIndex('articles_feed_item_unique').on(table.feedId, table.itemKey),
    index('articles_unread_by_published').on(
      table.readAt,
      table.publishedAt,
      table.id
    ),
    index('articles_feed_unread_by_published').on(
      table.feedId,
      table.readAt,
      table.publishedAt,
      table.id
    ),
    index('articles_first_seen').on(table.firstSeenAt),
  ]
)

export const articleContent = sqliteTable('article_content', {
  articleId: integer('article_id')
    .primaryKey()
    .references(() => articles.id, { onDelete: 'cascade' }),
  html: text('html').notNull(),
})

export const prunedItems = sqliteTable(
  'pruned_items',
  {
    feedId: integer('feed_id')
      .notNull()
      .references(() => feeds.id, { onDelete: 'cascade' }),
    itemKey: text('item_key').notNull(),
    prunedAt: integer('pruned_at').notNull(),
    lastSeenAt: integer('last_seen_at').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.feedId, table.itemKey] }),
    index('pruned_items_last_seen_at').on(table.lastSeenAt),
  ]
)

export const dailyBackdrops = sqliteTable('daily_backdrops', {
  day: text('day').primaryKey(),
  imageUrl: text('image_url').notNull(),
  alt: text('alt').notNull(),
  color: text('color'),
  fetchedAt: integer('fetched_at').notNull(),
})
