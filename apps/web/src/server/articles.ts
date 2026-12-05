import { createServerFn } from '@tanstack/react-start'
import * as Schema from 'effect/Schema'

import {
  getArticle,
  hasArticlesSince,
  LIST_LIMIT,
  listArticles,
  markRead,
  markUnread,
  undoMarkRead,
  unreadCounts,
} from '@dusty/db'

import { dbFor } from '#/server/db'
import { ownerOnly } from '#/server/middleware'

const MAX_IDS = 20_000

export const getArticleList = createServerFn({ method: 'GET' })
  .middleware([ownerOnly])
  .validator(
    Schema.decodeUnknownSync(
      Schema.Struct({
        feedId: Schema.NullOr(Schema.Int),
        show: Schema.Literals(['unread', 'all']),
      })
    )
  )
  .handler(async ({ context, data }) => {
    const db = dbFor(context.env)
    const snapshotAt = Date.now()

    const [rows, counts] = await Promise.all([
      listArticles(db, {
        feedId: data.feedId,
        seenBy: snapshotAt,
        show: data.show,
      }),
      unreadCounts(db, { seenBy: snapshotAt }),
    ])

    return { rows, counts, snapshotAt, truncated: rows.length >= LIST_LIMIT }
  })

export const checkForNewArticles = createServerFn({ method: 'GET' })
  .middleware([ownerOnly])
  .validator(
    Schema.decodeUnknownSync(
      Schema.Struct({
        feedId: Schema.NullOr(Schema.Int),
        snapshotAt: Schema.Int,
      })
    )
  )
  .handler(async ({ context, data }) => ({
    ready: await hasArticlesSince(dbFor(context.env), {
      feedId: data.feedId,
      after: data.snapshotAt,
    }),
  }))

export const getArticleToRead = createServerFn({ method: 'GET' })
  .middleware([ownerOnly])
  .validator(Schema.decodeUnknownSync(Schema.Struct({ id: Schema.Int })))
  .handler(({ context, data }) => getArticle(dbFor(context.env), data.id))

export const markArticlesRead = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(
    Schema.decodeUnknownSync(
      Schema.Struct({
        ids: Schema.Array(Schema.Int).check(Schema.isMaxLength(MAX_IDS)),
        snapshotAt: Schema.NullOr(Schema.Int),
      })
    )
  )
  .handler(async ({ context, data }) => {
    const actionId = crypto.randomUUID()

    const changed = await markRead(dbFor(context.env), {
      ids: data.ids,
      snapshotAt: data.snapshotAt,
      actionId,
      now: Date.now(),
    })

    return { actionId, changed }
  })

export const markArticleUnread = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(Schema.decodeUnknownSync(Schema.Struct({ id: Schema.Int })))
  .handler(async ({ context, data }) => ({
    changed: await markUnread(dbFor(context.env), data.id),
  }))

export const undoMarkArticlesRead = createServerFn({ method: 'POST' })
  .middleware([ownerOnly])
  .validator(
    Schema.decodeUnknownSync(
      Schema.Struct({
        actionId: Schema.String.check(Schema.isMaxLength(64)),
      })
    )
  )
  .handler(async ({ context, data }) => ({
    restored: await undoMarkRead(dbFor(context.env), data.actionId),
  }))
