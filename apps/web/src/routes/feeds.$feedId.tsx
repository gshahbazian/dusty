import { createFileRoute, notFound, useNavigate } from '@tanstack/react-router'

import { UnreadPage } from '#/components/unread/unread-page'
import { parseFeedSearch } from '#/lib/article-search'
import { getArticleList } from '#/server/articles'

const parseFeedId = (raw: string): number => {
  const id = Number(raw)

  if (!Number.isInteger(id) || id <= 0) throw notFound()

  return id
}

export const Route = createFileRoute('/feeds/$feedId')({
  validateSearch: parseFeedSearch,
  loaderDeps: ({ search }) => ({ show: search.show ?? 'unread' }),
  loader: ({ params, deps }) =>
    getArticleList({
      data: { feedId: parseFeedId(params.feedId), show: deps.show },
    }),
  component: FeedArticles,
})

function FeedArticles() {
  const data = Route.useLoaderData()
  const { feedId } = Route.useParams()
  const { article, show } = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  return (
    <UnreadPage
      key={`${feedId}-${show ?? 'unread'}`}
      data={data}
      feedId={Number(feedId)}
      listShow={{
        show: show ?? 'unread',
        onChange: (next) =>
          void navigate({
            search: { show: next === 'all' ? 'all' : undefined },
          }),
      }}
      articleId={article ?? null}
      onOpenArticle={(id) =>
        void navigate({
          search: (prev) => ({ ...prev, article: id ?? undefined }),
          resetScroll: false,
        })
      }
    />
  )
}
