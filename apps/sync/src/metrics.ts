import * as Context from 'effect/Context'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'

import type { FetchErrorType, HealthCounts, SyncTrigger } from '@dusty/db'

export type FeedOutcome = 'ok' | 'not_modified' | FetchErrorType

export interface RunMetrics {
  readonly trigger: SyncTrigger
  readonly outcome: 'completed' | 'cut_short'
  readonly durationMs: number
  readonly feedsTotal: number
  readonly feedsOk: number
  readonly feedsFailed: number
  readonly feedsSkipped: number
  readonly itemsNew: number
  readonly articlesPruned: number
  readonly health: HealthCounts
}

export interface FeedMetrics {
  readonly trigger: SyncTrigger
  readonly feedId: number
  readonly feedUrl: string
  readonly outcome: FeedOutcome
  readonly httpStatus: number | null
  readonly durationMs: number
  readonly itemsFound: number
  readonly itemsNew: number
}

export class Metrics extends Context.Service<
  Metrics,
  {
    readonly runFinished: (point: RunMetrics) => Effect.Effect<void>
    readonly feedFetched: (point: FeedMetrics) => Effect.Effect<void>
  }
>()('dusty/Metrics') {}

export interface DataPointWriter {
  readonly writeDataPoint: (point: {
    readonly indexes: string[]
    readonly blobs: string[]
    readonly doubles: number[]
  }) => void
}

export const analyticsEngineMetrics = (dataset: DataPointWriter) => {
  const write = (
    point: Parameters<DataPointWriter['writeDataPoint']>[0]
  ): Effect.Effect<void> =>
    Effect.try({
      try: () => dataset.writeDataPoint(point),
      catch: (cause) => cause,
    }).pipe(
      Effect.catch((error) =>
        Effect.logWarning('metrics write failed').pipe(
          Effect.annotateLogs({ error: String(error) })
        )
      )
    )

  return Metrics.of({
    runFinished: (point) =>
      write({
        indexes: ['run'],
        blobs: ['run', point.trigger, point.outcome],
        doubles: [
          point.durationMs,
          point.feedsTotal,
          point.feedsOk,
          point.feedsFailed,
          point.feedsSkipped,
          point.itemsNew,
          point.articlesPruned,
          point.health.healthy,
          point.health.stale,
          point.health.failing,
        ],
      }),
    feedFetched: (point) =>
      write({
        indexes: [String(point.feedId)],
        blobs: ['feed', point.trigger, point.outcome, point.feedUrl],
        doubles: [
          point.durationMs,
          point.httpStatus ?? 0,
          point.itemsFound,
          point.itemsNew,
        ],
      }),
  })
}

export const recordingMetrics = () => {
  const runs: RunMetrics[] = []
  const feeds: FeedMetrics[] = []

  const layer = Layer.succeed(
    Metrics,
    Metrics.of({
      runFinished: (point) => Effect.sync(() => void runs.push(point)),
      feedFetched: (point) => Effect.sync(() => void feeds.push(point)),
    })
  )

  return { layer, runs, feeds }
}
