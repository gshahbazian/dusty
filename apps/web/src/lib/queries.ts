import { queryOptions } from '@tanstack/react-query'

import { checkForNewArticles, getArticleToRead } from '#/server/articles'
import { getBackdrop } from '#/server/backdrop'

export const articleQuery = (id: number) =>
  queryOptions({
    queryKey: ['article', id],
    queryFn: () => getArticleToRead({ data: { id } }),
    staleTime: Infinity,
  })

export const backdropQuery = (day: string) =>
  queryOptions({
    queryKey: ['backdrop', day],
    queryFn: () => getBackdrop({ data: { day } }),
    staleTime: Infinity,
    gcTime: Infinity,
  })

const NEW_ARTICLES_POLL_MS = 30_000

export const newArticlesQuery = (feedId: number | null, snapshotAt: number) =>
  queryOptions({
    queryKey: ['new-articles', feedId, snapshotAt],
    queryFn: () => checkForNewArticles({ data: { feedId, snapshotAt } }),
    refetchInterval: (query) =>
      query.state.data?.ready === true ? false : NEW_ARTICLES_POLL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: (query) => query.state.data?.ready !== true,
    staleTime: 0,
    gcTime: 0,
  })
