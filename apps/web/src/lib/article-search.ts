import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'

export interface ArticleSearch {
  readonly article?: number | undefined
}

const decodeArticleId = Schema.decodeUnknownOption(
  Schema.Int.check(Schema.isGreaterThan(0))
)

export const parseArticleSearch = (search: {
  readonly article?: unknown
}): ArticleSearch => ({
  article: Option.getOrUndefined(decodeArticleId(search.article)),
})

export interface FeedSearch extends ArticleSearch {
  readonly show?: 'all' | undefined
}

const decodeShow = Schema.decodeUnknownOption(Schema.Literal('all'))

export const parseFeedSearch = (search: {
  readonly article?: unknown
  readonly show?: unknown
}): FeedSearch => ({
  ...parseArticleSearch(search),
  show: Option.getOrUndefined(decodeShow(search.show)),
})
