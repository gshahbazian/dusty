import { cn } from 'cn'
import { RefreshCwIcon } from 'lucide-react'

import type { FeedCount } from '@dusty/db'

import { Button } from '#/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '#/components/ui/toggle-group'
import { NativeSelect, NativeSelectOption } from '#/components/ui/native-select'

import { RelativeTime } from '#/components/relative-time'
import { withCount, type Counts } from '#/components/unread/list-state'
import type { ListShowControl } from '#/components/unread/unread-page'

export function ListHeader({
  feedId,
  listShow,
  counts,
  feeds,
  snapshotAt,
  now,
  shown,
  truncated,
  refreshing,
  onRefresh,
  newArticlesReady,
  onShowNewArticles,
  onPickFeed,
}: {
  feedId: number | null
  listShow: ListShowControl | undefined
  counts: Counts
  feeds: readonly FeedCount[]
  snapshotAt: number
  now: number
  shown: number
  truncated: boolean
  refreshing: boolean
  onRefresh: () => void
  newArticlesReady: boolean
  onShowNewArticles: () => void
  onPickFeed: (feedId: number | null) => void
}) {
  return (
    <div data-list-header className="flex flex-col gap-2 border-b p-3">
      <NativeSelect
        aria-label="Feed"
        value={feedId ?? ''}
        onChange={(event) => {
          event.currentTarget.blur()
          onPickFeed(
            event.target.value === '' ? null : Number(event.target.value)
          )
        }}
        className="w-full pointer-coarse:[&_select]:h-9 pointer-coarse:[&_select]:text-sm"
      >
        <NativeSelectOption value="">
          {withCount('All unread', counts.total)}
        </NativeSelectOption>
        {feeds.map((feed) => (
          <NativeSelectOption key={feed.feedId} value={feed.feedId}>
            {withCount(feed.title, feed.unread)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
      <h1 className="sr-only">
        {listTitle(feedId, counts)} {countFor(feedId, counts)} unread
      </h1>
      <div className="text-muted-foreground flex items-center gap-2 text-xs">
        {listShow !== undefined && (
          <ToggleGroup
            aria-label="Show"
            variant="outline"
            size="sm"
            spacing={0}
            value={[listShow.show]}
            onValueChange={(value) => {
              const [next] = value

              if (next === 'unread' || next === 'all') listShow.onChange(next)
            }}
          >
            <ToggleGroupItem
              value="unread"
              className="min-w-16 pointer-coarse:min-h-9"
            >
              Unread
            </ToggleGroupItem>
            <ToggleGroupItem
              value="all"
              className="min-w-16 pointer-coarse:min-h-9"
            >
              All
            </ToggleGroupItem>
          </ToggleGroup>
        )}
        {newArticlesReady && (
          <Button
            variant="link"
            size="sm"
            title="Load new articles (R)"
            onClick={onShowNewArticles}
            disabled={refreshing}
            className="ml-auto px-0 pointer-coarse:min-h-9"
          >
            New articles ready
          </Button>
        )}
        {!newArticlesReady && (
          <span className="ml-auto">
            Updated <RelativeTime at={snapshotAt} now={now} />
          </span>
        )}
        <Button
          variant="outline"
          size="icon-sm"
          aria-label="Refresh"
          title="Refresh (r)"
          onClick={onRefresh}
          disabled={refreshing}
          className="pointer-coarse:min-h-9 pointer-coarse:min-w-9"
        >
          <RefreshCwIcon
            aria-hidden
            className={cn(refreshing && 'animate-spin')}
          />
        </Button>
      </div>
      {truncated && (
        <p className="text-muted-foreground text-sm">
          Showing the first {shown.toLocaleString('en-US')}. Refresh after
          clearing these to load more.
        </p>
      )}
    </div>
  )
}

function listTitle(feedId: number | null, counts: Counts): string {
  if (feedId === null) return 'All unread'

  const feed = counts.byFeed.find((count) => count.feedId === feedId)

  return feed?.title ?? 'Feed not found'
}

const countFor = (feedId: number | null, counts: Counts): number => {
  if (feedId === null) return counts.total

  return counts.byFeed.find((count) => count.feedId === feedId)?.unread ?? 0
}
