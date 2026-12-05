import type { Subscription } from '@dusty/db'

import { duration } from '#/lib/time'
import { compareNames } from '#/lib/names'

export type SortOrder = 'name' | 'attention' | 'latest'

export interface HealthLabel {
  readonly text: string
  readonly tone: 'good' | 'warn' | 'bad'
}

export function healthLabel(subscription: Subscription): HealthLabel {
  if (subscription.health === 'failing') return { text: 'Failing', tone: 'bad' }

  if (subscription.lastSuccessAt === null) {
    return { text: 'Never synced', tone: 'warn' }
  }

  if (subscription.health === 'stale') return { text: 'Stale', tone: 'warn' }

  return { text: 'Healthy', tone: 'good' }
}

export interface FailureNote {
  readonly text: string
  readonly flagged: boolean
}

export function failureNote(
  subscription: Subscription,
  now: number
): FailureNote | null {
  if (subscription.firstFailureAt === null) return null

  const times = subscription.consecutiveFailures
  const error = subscription.lastError ?? 'unknown error'

  if (subscription.health === 'failing') {
    const since = duration(now - subscription.firstFailureAt)
    const inARow = times === 1 ? 'once' : `${times} times in a row`

    return { text: `Failing for ${since}, ${inARow}: ${error}`, flagged: true }
  }

  const inARow = times === 1 ? '' : ` (${times} times in a row)`

  return { text: `Last fetch failed: ${error}${inARow}`, flagged: false }
}

const ATTENTION_ORDER = { failing: 0, stale: 1, healthy: 2 } as const

const byName = (a: Subscription, b: Subscription) =>
  compareNames(a.title, b.title)

export function sortSubscriptions(
  subscriptions: readonly Subscription[],
  order: SortOrder
): Subscription[] {
  if (order === 'name') return subscriptions.toSorted(byName)

  if (order === 'latest') {
    return subscriptions.toSorted(
      (a, b) =>
        (b.lastPublishedAt ?? -Infinity) - (a.lastPublishedAt ?? -Infinity) ||
        byName(a, b)
    )
  }

  return subscriptions.toSorted(
    (a, b) =>
      ATTENTION_ORDER[a.health] - ATTENTION_ORDER[b.health] || byName(a, b)
  )
}

export const needsAttention = (subscription: Subscription): boolean =>
  subscription.health !== 'healthy'

export function removeConfirmation(subscription: Subscription): string {
  const count = subscription.unread

  if (count === 0) return `Remove ${subscription.title}?`

  const articles = count === 1 ? 'article' : 'articles'

  return `Remove ${subscription.title} and its ${count} unread ${articles}?`
}
