import { resolve } from 'node:path'

import * as Cloudflare from '@alchemy.run/cloudflare'
import * as Alchemy from 'alchemy'
import * as Output from 'alchemy/Output'
import { AlchemyContext } from 'alchemy/AlchemyContext'
import * as Config from 'effect/Config'
import * as Effect from 'effect/Effect'
import * as Layer from 'effect/Layer'
import * as Redacted from 'effect/Redacted'

import { SETTING_DEFAULTS } from '~/apps/sync/src/config'
import { Sync } from '~/apps/sync/src/contract'
import SyncLive, { COMPATIBILITY_DATE } from '~/apps/sync/src/worker'
import { PUBLIC_PATHS } from '~/apps/web/src/server/public-paths'
import { Database } from '~/infra/database'
import { DEV_WEB_PORT } from '~/infra/dev'

const deployedAccess = Effect.fn(function* (dev: boolean, ownerEmail: string) {
  if (dev) return undefined

  const teamDomain = yield* Config.String('ACCESS_TEAM_DOMAIN').pipe(
    Effect.orDie
  )

  const application = yield* Cloudflare.Access.Application('Access', {
    type: 'self_hosted',
    policies: [{ decision: 'allow', include: [{ email: ownerEmail }] }],
    sessionDuration: '720h',
  })

  return { teamDomain, application }
})

const publicPaths = (url: Output.Output<string>) =>
  Cloudflare.Access.Application('PublicPaths', {
    type: 'self_hosted',
    destinations: url.pipe(
      Output.map((webUrl) =>
        PUBLIC_PATHS.map((path) => ({
          type: 'public' as const,
          uri: `${new URL(webUrl).host}${path}`,
        }))
      )
    ),
    policies: [{ decision: 'bypass', include: ['everyone'] }],
  })

const healthSetting = (
  name: 'FEED_FAILING_AFTER_HOURS' | 'FEED_STALE_AFTER_DAYS'
) =>
  Config.Int(name).pipe(
    Config.withDefault(SETTING_DEFAULTS[name]),
    Config.map(String),
    Effect.orDie
  )

export class Web extends Cloudflare.Website.Vite<Web>()(
  'Web',
  Effect.gen(function* () {
    const { dev } = yield* AlchemyContext
    const ownerEmail = yield* Config.String('OWNER_EMAIL').pipe(Effect.orDie)

    const access = yield* deployedAccess(dev, ownerEmail)

    const unsplashKey = yield* Config.Redacted('UNSPLASH_ACCESS_KEY').pipe(
      Config.withDefault(Redacted.make('')),
      Effect.orDie
    )

    const healthEnv = {
      FEED_FAILING_AFTER_HOURS: yield* healthSetting(
        'FEED_FAILING_AFTER_HOURS'
      ),
      FEED_STALE_AFTER_DAYS: yield* healthSetting('FEED_STALE_AFTER_DAYS'),
    }

    return {
      rootDir: resolve(import.meta.dirname, 'apps/web'),
      main: 'src/worker.ts',
      compatibility: { date: COMPATIBILITY_DATE },
      assets: { runWorkerFirst: true },
      workersDev: { enabled: true, previewsEnabled: false },
      observability: {
        enabled: true,
        traces: { enabled: true },
        logs: { enabled: true, invocationLogs: true },
      },
      access: access?.application,
      dev: { port: DEV_WEB_PORT, strictPort: true },
      env: {
        DB: Database,
        SYNC: Sync,
        AUTH_MODE: dev ? 'dev' : 'access',
        LOCAL_DEV: dev ? 'true' : 'false',
        OWNER_EMAIL: ownerEmail,
        ACCESS_TEAM_DOMAIN: access?.teamDomain ?? '',
        ACCESS_AUD: access?.application.aud ?? '',
        UNSPLASH_ACCESS_KEY: unsplashKey,
        ...healthEnv,
      },
    }
  })
) {}

export type WebEnv = Cloudflare.InferEnv<typeof Web>

const state = Layer.unwrap(
  Effect.gen(function* () {
    const { dev } = yield* AlchemyContext

    return dev ? Alchemy.localState() : Cloudflare.state()
  })
)

export default Alchemy.Stack(
  'Dusty',
  {
    providers: Cloudflare.providers(),
    state,
  },
  Effect.gen(function* () {
    const { dev } = yield* AlchemyContext
    const database = yield* Database
    const web = yield* Web

    if (!dev) yield* publicPaths(web.url.as<string>())

    return {
      url: web.url.as<string>(),
      databaseName: database.databaseName,
    }
  }).pipe(Effect.provide(SyncLive))
)
