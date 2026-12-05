import { cn } from 'cn'
import {
  BookOpenIcon,
  CheckCheckIcon,
  CheckIcon,
  CircleDotIcon,
  ExternalLinkIcon,
} from 'lucide-react'

import type { ArticleRow } from '@dusty/db'

import { Button } from '#/components/ui/button'
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '#/components/ui/context-menu'

import { RelativeTime } from '#/components/relative-time'
import { articles } from '#/components/unread/list-state'
import { openInNewTab } from '#/lib/open-in-new-tab'

export interface RowActions {
  readonly busy: boolean
  readonly isRead: (id: number) => boolean
  readonly open: (index: number) => void
  readonly markRead: (id: number) => void
  readonly markUnread: (id: number) => void
  readonly markAllAbove: (id: number) => void
}

export function ArticleListItem({
  row,
  index,
  setSize,
  offset,
  measureRef,
  open,
  cursor,
  now,
  showFeed,
  confirming,
  onAskAbove,
  actions,
}: {
  row: ArticleRow
  index: number
  setSize: number
  offset: number
  measureRef: (element: HTMLLIElement | null) => void
  open: boolean
  cursor: boolean
  now: number
  showFeed: boolean
  confirming: boolean
  onAskAbove: () => void
  actions: RowActions
}) {
  const title = row.title ?? 'Untitled'
  const position = index + 1
  const above = index
  const first = index === 0
  const read = actions.isRead(row.id)
  const { busy } = actions
  const onOpen = () => actions.open(index)
  const onMarkAllAbove = () => actions.markAllAbove(row.id)

  const toggleRead = () => {
    if (read) {
      actions.markUnread(row.id)

      return
    }

    actions.markRead(row.id)
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={<li ref={measureRef} />}
        data-index={index}
        data-article-id={row.id}
        data-cursor={cursor ? 'true' : undefined}
        aria-posinset={position}
        aria-setsize={setSize}
        style={{ transform: `translateY(${offset}px)` }}
        className={cn(
          'hover:bg-muted/50 absolute top-0 left-0 w-full border-b px-3 py-3',
          open && 'bg-muted',
          read && 'hover:bg-muted/25 border-border/50 *:opacity-50',
          read && open && 'bg-muted/50',
          cursor &&
            'before:absolute before:inset-y-0 before:left-0 before:w-1 before:bg-primary'
        )}
      >
        <button
          type="button"
          onClick={(event) => {
            event.currentTarget.blur()
            onOpen()
          }}
          className="focus-visible:after:ring-ring block w-full text-left outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset pointer-coarse:min-h-11"
          aria-current={open ? 'true' : undefined}
        >
          <span className="block font-medium break-words">
            <span>{title}</span>
            {read && <span className="sr-only"> (read)</span>}
          </span>
          {row.excerpt !== null && (
            <span className="text-muted-foreground mt-0.5 line-clamp-2 text-xs">
              {row.excerpt}
            </span>
          )}
        </button>
        <div className="text-muted-foreground mt-1 flex flex-wrap gap-x-3 text-xs">
          {showFeed && <span>{row.feedTitle}</span>}
          <RelativeTime
            at={row.publishedAt}
            now={now}
            className="relative z-10"
          />
        </div>
        <div className="mt-1 -ml-2 flex gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground relative z-10 pointer-coarse:min-w-11"
            onClick={(event) => {
              event.currentTarget.blur()
              toggleRead()
            }}
            disabled={busy}
            aria-label={read ? `Mark ${title} unread` : `Mark ${title} read`}
            title={read ? 'Mark unread' : 'Mark read'}
          >
            {read ? <CircleDotIcon /> : <CheckIcon />}
          </Button>
          {!first && !confirming && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground relative z-10 pointer-coarse:min-w-11"
              onClick={onAskAbove}
              disabled={busy}
              aria-label={`Mark all above ${title} as read`}
              title="Mark all above as read"
            >
              <CheckCheckIcon />
            </Button>
          )}
          {!first && confirming && (
            <Button
              size="sm"
              className="relative z-10"
              onClick={(event) => {
                event.currentTarget.blur()
                onMarkAllAbove()
              }}
              disabled={busy}
              aria-label={`Confirm: mark ${articles(above)} above ${title} as read`}
            >
              Mark {above} above?
            </Button>
          )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="min-w-56">
        <ContextMenuItem onClick={onOpen}>
          <BookOpenIcon />
          Open
          <ContextMenuShortcut className="pointer-coarse:hidden">
            ↵
          </ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem
          disabled={row.url === null}
          onClick={() => {
            if (row.url !== null) openInNewTab(row.url)
          }}
        >
          <ExternalLinkIcon />
          Open page in new tab
          <ContextMenuShortcut className="pointer-coarse:hidden">
            o
          </ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem disabled={busy} onClick={toggleRead}>
          {read ? <CircleDotIcon /> : <CheckIcon />}
          {read ? 'Mark unread' : 'Mark read'}
          <ContextMenuShortcut className="pointer-coarse:hidden">
            m
          </ContextMenuShortcut>
        </ContextMenuItem>
        <ContextMenuItem disabled={busy || first} onClick={onMarkAllAbove}>
          <CheckCheckIcon />
          Mark all above as read
          <ContextMenuShortcut className="pointer-coarse:hidden">
            A
          </ContextMenuShortcut>
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  )
}
