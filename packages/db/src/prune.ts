import { sql } from 'drizzle-orm'

import type { Db } from '#/client'

export interface PruneOptions {
  readonly now: number
  readonly readRetentionMs: number
  readonly prunedItemRetentionMs: number
}

export interface PruneResult {
  readonly articlesDeleted: number
  readonly prunedKeysDropped: number
}

export const pruneArticles = async (
  db: Db,
  options: PruneOptions
): Promise<PruneResult> => {
  const { now } = options
  const readCutoff = now - options.readRetentionMs
  const prunedCutoff = now - options.prunedItemRetentionMs

  const [, deleted, dropped] = await db.batch([
    db.run(sql`
      insert into pruned_items (feed_id, item_key, pruned_at, last_seen_at)
      select feed_id, item_key, ${now}, ${now} from articles
      where read_at is not null and read_at <= ${readCutoff}
      on conflict do nothing
    `),
    db.all<{ id: number }>(sql`
      delete from articles
      where read_at is not null and read_at <= ${readCutoff}
      returning id
    `),
    db.run(sql`
      delete from pruned_items
      where last_seen_at <= ${prunedCutoff}
        and last_seen_at < (
          select last_success_at from feeds where feeds.id = pruned_items.feed_id
        )
    `),
  ])

  return {
    articlesDeleted: deleted.length,
    prunedKeysDropped: dropped.meta.changes,
  }
}
