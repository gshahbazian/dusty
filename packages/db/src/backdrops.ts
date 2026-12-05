import { eq, lt } from 'drizzle-orm'

import type { Db } from '#/client'
import { dailyBackdrops } from '#/schema'

export interface DailyBackdrop {
  readonly imageUrl: string
  readonly alt: string
  readonly color: string | null
}

export const getDailyBackdrop = async (
  db: Db,
  day: string
): Promise<DailyBackdrop | null> => {
  const [row] = await db
    .select({
      imageUrl: dailyBackdrops.imageUrl,
      alt: dailyBackdrops.alt,
      color: dailyBackdrops.color,
    })
    .from(dailyBackdrops)
    .where(eq(dailyBackdrops.day, day))

  return row ?? null
}

export const saveDailyBackdrop = async (
  db: Db,
  day: string,
  backdrop: DailyBackdrop,
  now: number
): Promise<DailyBackdrop> => {
  await db
    .insert(dailyBackdrops)
    .values({ day, ...backdrop, fetchedAt: now })
    .onConflictDoNothing()

  await db.delete(dailyBackdrops).where(lt(dailyBackdrops.day, day))

  return (await getDailyBackdrop(db, day)) ?? backdrop
}
