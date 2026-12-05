import { sql, type SQL } from 'drizzle-orm'

import type { Db } from '#/client'

export interface HealthOptions {
  readonly now: number
  readonly failingAfterMs: number
  readonly staleAfterMs: number
}

export type FeedHealth = 'healthy' | 'stale' | 'failing'

export const feedHealthSql = (options: HealthOptions): SQL<FeedHealth> => {
  const failingBefore = options.now - options.failingAfterMs
  const staleBefore = options.now - options.staleAfterMs

  return sql<FeedHealth>`case
    when coalesce(feeds.last_success_at, feeds.created_at) <= ${failingBefore}
      then 'failing'
    when coalesce(feeds.last_published_at, 0) <= ${staleBefore}
      then 'stale'
    else 'healthy'
  end`
}

export type HealthCounts = Readonly<Record<FeedHealth, number>>

export const countFeedHealth = async (
  db: Db,
  options: HealthOptions
): Promise<HealthCounts> => {
  const rows = await db.all<{ health: FeedHealth; count: number }>(sql`
    select ${feedHealthSql(options)} as health, count(*) as count
    from feeds
    group by health
  `)

  const counts = { healthy: 0, stale: 0, failing: 0 }

  for (const row of rows) counts[row.health] = row.count

  return counts
}
