import * as Config from 'effect/Config'
import * as Effect from 'effect/Effect'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

export interface SyncSettings {
  readonly skipWindowMs: number
  readonly leaseMarginMs: number
  readonly scheduledBudgetMs: number
  readonly onDemandBudgetMs: number
  readonly concurrency: number
  readonly feedTimeoutMs: number
  readonly maxFeedBytes: number
  readonly userAgent: string
  readonly readRetentionMs: number
  readonly prunedItemRetentionMs: number
  readonly failingAfterMs: number
  readonly staleAfterMs: number
}

export const SETTING_DEFAULTS = {
  SYNC_SKIP_WINDOW_MINUTES: 5,
  SYNC_SCHEDULED_BUDGET_SECONDS: 600,
  SYNC_ON_DEMAND_BUDGET_SECONDS: 25,
  SYNC_CONCURRENCY: 6,
  SYNC_FEED_TIMEOUT_SECONDS: 15,
  READ_RETENTION_DAYS: 14,
  PRUNED_ITEM_RETENTION_DAYS: 30,
  FEED_FAILING_AFTER_HOURS: 48,
  FEED_STALE_AFTER_DAYS: 90,
} as const

type SettingName = keyof typeof SETTING_DEFAULTS

const SETTING_NAMES = Object.keys(SETTING_DEFAULTS).filter(
  (name): name is SettingName => Object.hasOwn(SETTING_DEFAULTS, name)
)

const int = (name: SettingName) =>
  Config.Int(name).pipe(Config.withDefault(SETTING_DEFAULTS[name]))

const cronConfig = Config.String('SYNC_CRON').pipe(
  Config.withDefault('17 * * * *')
)

export const syncSettingsEnv = Effect.gen(function* () {
  const settings = yield* Effect.forEach(SETTING_NAMES, (name) =>
    Effect.map(int(name), (value) => [name, String(value)] as const)
  )

  return Object.fromEntries([['SYNC_CRON', yield* cronConfig], ...settings])
})

export const SyncConfig = Config.all({
  cron: cronConfig,
  settings: Config.all({
    skipWindowMinutes: int('SYNC_SKIP_WINDOW_MINUTES'),
    scheduledBudgetSeconds: int('SYNC_SCHEDULED_BUDGET_SECONDS'),
    onDemandBudgetSeconds: int('SYNC_ON_DEMAND_BUDGET_SECONDS'),
    concurrency: int('SYNC_CONCURRENCY'),
    feedTimeoutSeconds: int('SYNC_FEED_TIMEOUT_SECONDS'),
    readRetentionDays: int('READ_RETENTION_DAYS'),
    prunedItemRetentionDays: int('PRUNED_ITEM_RETENTION_DAYS'),
    failingAfterHours: int('FEED_FAILING_AFTER_HOURS'),
    staleAfterDays: int('FEED_STALE_AFTER_DAYS'),
  }).pipe(Config.map(toSettings)),
})

interface RawSettings {
  readonly skipWindowMinutes: number
  readonly scheduledBudgetSeconds: number
  readonly onDemandBudgetSeconds: number
  readonly concurrency: number
  readonly feedTimeoutSeconds: number
  readonly readRetentionDays: number
  readonly prunedItemRetentionDays: number
  readonly failingAfterHours: number
  readonly staleAfterDays: number
}

function toSettings(raw: RawSettings): SyncSettings {
  return {
    skipWindowMs: raw.skipWindowMinutes * MINUTE,
    leaseMarginMs: LEASE_MARGIN_MS,
    scheduledBudgetMs: raw.scheduledBudgetSeconds * 1000,
    onDemandBudgetMs: raw.onDemandBudgetSeconds * 1000,
    concurrency: raw.concurrency,
    feedTimeoutMs: raw.feedTimeoutSeconds * 1000,
    maxFeedBytes: MAX_FEED_BYTES,
    userAgent: USER_AGENT,
    readRetentionMs: raw.readRetentionDays * DAY,
    prunedItemRetentionMs: raw.prunedItemRetentionDays * DAY,
    failingAfterMs: raw.failingAfterHours * HOUR,
    staleAfterMs: raw.staleAfterDays * DAY,
  }
}

export const LEASE_MARGIN_MS = 10_000

export const MAX_FEED_BYTES = 5 * 1024 * 1024

export const USER_AGENT = 'Dusty/1.0 (personal RSS reader)'
