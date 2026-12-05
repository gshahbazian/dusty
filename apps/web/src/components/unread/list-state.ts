import type { ArticleRow, FeedCount } from '@dusty/db'

import { compareNames } from '#/lib/names'

export type ReadOverrides = ReadonlyMap<number, boolean>

export const readWhenLoaded = (
  rows: readonly ArticleRow[]
): ReadonlySet<number> =>
  new Set(rows.flatMap((row) => (row.readAt === null ? [] : [row.id])))

export const isRead = (
  overrides: ReadOverrides,
  id: number,
  loadedRead: ReadonlySet<number> = new Set()
): boolean => overrides.get(id) ?? loadedRead.has(id)

export const withRead = (
  overrides: ReadOverrides,
  ids: readonly number[],
  read: boolean
): ReadOverrides => {
  const next = new Map(overrides)

  for (const id of ids) next.set(id, read)

  return next
}

export const idsAbove = (
  rows: readonly ArticleRow[],
  chosenId: number
): number[] => {
  const index = rows.findIndex((row) => row.id === chosenId)

  if (index <= 0) return []

  return rows.slice(0, index).map((row) => row.id)
}

export interface Counts {
  readonly total: number
  readonly byFeed: readonly FeedCount[]
}

export const adjustedCounts = (
  counts: readonly FeedCount[],
  rows: readonly ArticleRow[],
  overrides: ReadOverrides
): Counts => {
  const change = new Map<number, number>()

  for (const row of rows) {
    const before = row.readAt !== null
    const now = overrides.get(row.id) ?? before

    if (now === before) continue

    change.set(row.feedId, (change.get(row.feedId) ?? 0) + (now ? -1 : 1))
  }

  const byFeed = counts.map((count) => ({
    ...count,
    unread: Math.max(0, count.unread + (change.get(count.feedId) ?? 0)),
  }))

  return {
    total: byFeed.reduce((sum, count) => sum + count.unread, 0),
    byFeed,
  }
}

export const withCount = (label: string, count: number): string => {
  if (count === 0) return label

  return `${label} (${count})`
}

export const articles = (count: number): string =>
  count === 1 ? '1 article' : `${count} articles`

export const feedsByName = (feeds: readonly FeedCount[]): FeedCount[] =>
  feeds.toSorted((a, b) => compareNames(a.title, b.title))
