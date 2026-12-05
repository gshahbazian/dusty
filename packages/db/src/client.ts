import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1'

import { withBusyRetry } from '#/busy-retry'
import * as schema from '#/schema'

export type Db = DrizzleD1Database

export const createDb = (
  d1: D1Database,
  options: { readonly retryBusy?: boolean } = {}
): Db => drizzle(options.retryBusy === true ? withBusyRetry(d1) : d1)

export { schema }
