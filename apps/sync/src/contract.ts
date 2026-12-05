import * as Cloudflare from '@alchemy.run/cloudflare'
import type { RuntimeContext } from 'alchemy/RuntimeContext'
import type * as Effect from 'effect/Effect'

import type { SyncTrigger } from '@dusty/db'

import type { AddFeedResult, ImportEntry, ImportResult } from '#/add-feed'

export type { AddFeedResult, ImportEntry, ImportResult, SyncTrigger }

export type OnDemandTrigger = Exclude<
  SyncTrigger,
  'scheduled' | 'new_subscription'
>

export type SyncRunResult =
  | {
      readonly status: 'ran'
      readonly outcome: 'completed' | 'cut_short'
      readonly feedsSynced: number
      readonly feedsFailed: number
      readonly feedsSkipped: number
      readonly itemsNew: number
    }
  | { readonly status: 'skipped'; readonly reason: 'running' | 'recent' }

export class Sync extends Cloudflare.Worker<
  Sync,
  {
    readonly syncNow: (
      trigger: OnDemandTrigger
    ) => Effect.Effect<SyncRunResult, never, RuntimeContext>
    readonly addFeed: (
      url: string
    ) => Effect.Effect<AddFeedResult, never, RuntimeContext>
    readonly importFeeds: (
      entries: readonly ImportEntry[]
    ) => Effect.Effect<readonly ImportResult[], never, RuntimeContext>
  }
>()('Sync') {}
