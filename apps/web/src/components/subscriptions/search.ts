import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'

import type { SortOrder } from '#/components/subscriptions/health'

export type SubscriptionsSearch = {
  readonly sort?: SortOrder | undefined
  readonly attention?: boolean | undefined
}

const decodeSort = Schema.decodeUnknownOption(
  Schema.Literals(['name', 'attention', 'latest'])
)

const decodeAttention = Schema.decodeUnknownOption(Schema.Boolean)

export const parseSubscriptionsSearch = (search: {
  readonly sort?: unknown
  readonly attention?: unknown
}): SubscriptionsSearch => ({
  sort: Option.getOrUndefined(decodeSort(search.sort)),
  attention: Option.getOrUndefined(decodeAttention(search.attention)),
})
