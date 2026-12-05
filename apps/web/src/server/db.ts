import { createDb, type Db } from '@dusty/db'

import type { WebEnv } from '~/alchemy.run'

export const dbFor = (env: WebEnv): Db =>
  createDb(env.DB, { retryBusy: env.LOCAL_DEV === 'true' })
