import { cn } from 'cn'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { useRef, useState } from 'react'

import type { ArticleRow, FeedCount, ListShow } from '@dusty/db'

import { openInNewTab } from '#/lib/open-in-new-tab'
import { newArticlesQuery } from '#/lib/queries'
import { syncForRefresh } from '#/server/functions'
import { useCommands } from '#/components/keyboard/keyboard-shortcuts'
import { ArticleList } from '#/components/unread/article-list'
import { ArticleView } from '#/components/unread/article-view'
import {
  cursorIndex,
  feedFromPath,
  neighborFeed,
} from '#/components/unread/cursor'
import { ListHeader } from '#/components/unread/list-header'
import { adjustedCounts, feedsByName } from '#/components/unread/list-state'
import { EmptyPane } from '#/components/unread/empty-pane'
import { MobileArticleBar } from '#/components/unread/mobile-article-bar'
import { NoticeBar } from '#/components/unread/notice-bar'
import {
  articleNeighbors,
  commandsFor,
} from '#/components/unread/unread-commands'
import { useListNavigation } from '#/components/unread/use-list-navigation'
import { useUnreadList } from '#/components/unread/use-unread-list'

export interface ListShowControl {
  readonly show: ListShow
  readonly onChange: (show: ListShow) => void
}

export interface UnreadListData {
  readonly rows: readonly ArticleRow[]
  readonly counts: readonly FeedCount[]
  readonly snapshotAt: number
  readonly truncated: boolean
}

export function UnreadPage({
  data,
  feedId,
  listShow,
  articleId,
  onOpenArticle,
}: {
  data: UnreadListData
  feedId: number | null
  listShow?: ListShowControl
  articleId: number | null
  onOpenArticle: (id: number | null) => void
}) {
  const [cursorId, setCursorId] = useState<number | null>(articleId)

  const listKey = `${feedId ?? 'all'}-${listShow?.show ?? 'unread'}`

  return (
    <UnreadSnapshot
      key={data.snapshotAt}
      data={data}
      feedId={feedId}
      listShow={listShow}
      listKey={listKey}
      articleId={articleId}
      cursorId={cursorId}
      onCursor={setCursorId}
      onOpenArticle={onOpenArticle}
    />
  )
}

function UnreadSnapshot({
  data,
  feedId,
  listShow,
  listKey,
  articleId,
  cursorId,
  onCursor,
  onOpenArticle,
}: {
  data: UnreadListData
  feedId: number | null
  listShow: ListShowControl | undefined
  listKey: string
  articleId: number | null
  cursorId: number | null
  onCursor: (id: number) => void
  onOpenArticle: (id: number | null) => void
}) {
  const { rows } = data
  const list = useUnreadList(rows, data.snapshotAt, articleId)
  const openRead = articleId !== null && list.isRead(articleId)

  const counts = adjustedCounts(data.counts, rows, list.overrides)
  const [now] = useState(() => Date.now())
  const { refreshing, refresh, reload } = useRefresh(list.fail)
  const newArticles = useQuery(newArticlesQuery(feedId, data.snapshotAt))
  const navigate = useNavigate()
  const router = useRouter()
  const articleScroll = useRef<HTMLElement>(null)

  const feeds = feedsByName(counts.byFeed)

  const cursor = cursorIndex(rows, cursorId)
  const articleOpen = articleId !== null

  const { listRef, announcement, moveTo, open } = useListNavigation({
    rows,
    cursor,
    openId: articleId,
    onCursor,
    onOpenArticle,
    markOpenedRead: list.markOpenedRead,
  })

  const neighbors = articleNeighbors(rows, cursor, articleId, open)

  const goToFeed = (id: number | null) => {
    if (id === null) {
      void navigate({ to: '/' })

      return
    }

    void navigate({ to: '/feeds/$feedId', params: { feedId: String(id) } })
  }

  useCommands('page', () =>
    commandsFor({
      rows,
      cursor,
      openId: articleId,
      list,
      moveTo,
      open,
      refresh: () => refresh(),
      showNewArticles: () => reload(),
      close: () => onOpenArticle(null),
      goToFeed: (direction) => {
        const order = [null, ...feeds.map((feed) => feed.feedId)]
        const current = feedFromPath(router.latestLocation.pathname)
        const next = neighborFeed(order, current, direction)

        if (next !== undefined) goToFeed(next)
      },
      scrollArticle: (pixels) =>
        articleScroll.current?.scrollBy({ top: pixels }),
      articleHeight: () => articleScroll.current?.clientHeight ?? 0,
      openUrl: openInNewTab,
      halfPage: (direction) => {
        const target = listRef.current?.halfPage(cursor, direction)

        if (target !== undefined) moveTo(target)
      },
    })
  )

  return (
    <div className="flex h-full">
      <aside
        aria-label="Articles"
        className={cn(
          'flex w-full flex-col border-r lg:w-96 lg:shrink-0',
          articleOpen && 'hidden lg:flex'
        )}
      >
        <ListHeader
          feedId={feedId}
          listShow={listShow}
          counts={counts}
          feeds={feeds}
          snapshotAt={data.snapshotAt}
          now={now}
          shown={rows.length}
          truncated={data.truncated}
          refreshing={refreshing}
          onRefresh={() => refresh()}
          newArticlesReady={newArticles.data?.ready === true}
          onShowNewArticles={() => reload()}
          onPickFeed={goToFeed}
        />

        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>

        <ArticleList
          ref={listRef}
          listKey={listKey}
          rows={rows}
          cursor={cursor}
          openId={articleId}
          now={now}
          showFeed={feedId === null}
          actions={{
            busy: list.busy,
            isRead: list.isRead,
            open,
            markRead: list.markOneRead,
            markUnread: list.markOneUnread,
            markAllAbove: list.markAllAbove,
          }}
        />
      </aside>

      <section
        key={articleId}
        ref={articleScroll}
        id="article-pane"
        aria-label="Article content"
        className={cn(
          'min-w-0 flex-1 overflow-y-auto',
          !articleOpen && 'hidden lg:block'
        )}
      >
        {articleId === null ? (
          <EmptyPane />
        ) : (
          <ArticleView articleId={articleId} />
        )}
      </section>

      {articleId !== null && (
        <MobileArticleBar
          read={openRead}
          onBack={() => onOpenArticle(null)}
          onPrevious={neighbors.previous}
          onNext={neighbors.next}
          onMarkRead={() => list.markOneRead(articleId)}
          onMarkUnread={() => list.markOneUnread(articleId)}
        />
      )}

      <NoticeBar
        aboveBar={articleOpen}
        notice={list.notice}
        busy={list.busy}
        onUndo={list.undo}
        onDismiss={list.dismissNotice}
      />
    </div>
  )
}

function useRefresh(onFailed: (text: string) => void) {
  const router = useRouter()

  const refresh = useMutation({
    mutationFn: async () => {
      await syncForRefresh()
      await router.invalidate()
    },
    onError: () =>
      onFailed("Couldn't check the feeds. The list is unchanged; try again."),
  })

  const reload = useMutation({
    mutationFn: () => router.invalidate(),
    onError: () =>
      onFailed("Couldn't load the new articles. The list is unchanged."),
  })

  const busy = refresh.isPending || reload.isPending

  return {
    refreshing: busy,
    refresh: () => {
      if (!busy) refresh.mutate()
    },
    reload: () => {
      if (!busy) reload.mutate()
    },
  }
}
