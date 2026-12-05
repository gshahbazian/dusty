import { and, eq, lte, or, sql } from 'drizzle-orm'

import type { Db } from '#/client'
import { syncState } from '#/schema'

const ROW_ID = 1

export type SyncTrigger =
  | 'scheduled'
  | 'on_load'
  | 'refresh'
  | 'new_subscription'

export type ClaimResult =
  | { readonly claimed: true }
  | { readonly claimed: false; readonly reason: 'running' | 'recent' }

export interface ClaimOptions {
  readonly runId: string
  readonly now: number
  readonly leaseMs: number
  readonly skipWindowMs: number
}

export const claimSyncRun = async (
  db: Db,
  trigger: SyncTrigger,
  options: ClaimOptions
): Promise<ClaimResult> => {
  const { runId, now, leaseMs, skipWindowMs } = options

  const claimed = await db
    .insert(syncState)
    .values({
      id: ROW_ID,
      runId,
      lastStartedAt: now,
      leaseUntil: now + leaseMs,
      lastTrigger: trigger,
    })
    .onConflictDoUpdate({
      target: syncState.id,
      set: {
        runId,
        lastStartedAt: now,
        leaseUntil: now + leaseMs,
        lastTrigger: trigger,
        lastOutcome: null,
      },
      setWhere: and(
        lte(syncState.leaseUntil, now),
        or(
          sql`${skipWindowMs} = 0`,
          lte(syncState.lastStartedAt, now - skipWindowMs)
        )
      ),
    })
    .returning({ id: syncState.id })

  if (claimed.length > 0) return { claimed: true }

  const [current] = await db
    .select({ leaseUntil: syncState.leaseUntil })
    .from(syncState)
    .where(eq(syncState.id, ROW_ID))

  const running = current !== undefined && current.leaseUntil > now

  return { claimed: false, reason: running ? 'running' : 'recent' }
}

export type SyncRunOutcome = 'completed' | 'cut_short' | 'failed'

export const finishSyncRun = async (
  db: Db,
  runId: string,
  outcome: SyncRunOutcome,
  now: number
): Promise<{ readonly released: boolean }> => {
  const released = await db
    .update(syncState)
    .set({ leaseUntil: now, lastFinishedAt: now, lastOutcome: outcome })
    .where(and(eq(syncState.id, ROW_ID), eq(syncState.runId, runId)))
    .returning({ id: syncState.id })

  return { released: released.length > 0 }
}
