import { measureElement, useVirtualizer } from '@tanstack/react-virtual'
import {
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'

import type { ArticleRow } from '@dusty/db'

import {
  ArticleListItem,
  type RowActions,
} from '#/components/unread/article-list-item'

const ESTIMATED_ROW_PX = 120

const WIDE_SCREEN = '(min-width: 64rem)'

const CONFIRM_MS = 4000

const REVEAL_TOP_PX = 8
const REVEAL_BOTTOM_PX = 72

export interface ArticleListHandle {
  readonly reveal: (index: number) => void
  readonly halfPage: (from: number, direction: 1 | -1) => number
}

export function ArticleList({
  ref,
  listKey,
  rows,
  cursor,
  openId,
  now,
  showFeed,
  actions,
}: {
  ref: Ref<ArticleListHandle>
  listKey: string
  rows: readonly ArticleRow[]
  cursor: number
  openId: number | null
  now: number
  showFeed: boolean
  actions: RowActions
}) {
  const scroller = useRef<HTMLDivElement>(null)

  const [askingId, setAskingId] = useState<number | null>(null)

  useEffect(() => {
    if (askingId === null) return

    const reset = setTimeout(() => setAskingId(null), CONFIRM_MS)

    return () => clearTimeout(reset)
  }, [askingId])

  const rowActions: RowActions = {
    ...actions,
    open: (index) => {
      setAskingId(null)
      actions.open(index)
    },
    markRead: (id) => {
      setAskingId(null)
      actions.markRead(id)
    },
    markUnread: (id) => {
      setAskingId(null)
      actions.markUnread(id)
    },
    markAllAbove: (id) => {
      setAskingId(null)
      actions.markAllAbove(id)
    },
  }

  // oxlint-disable-next-line react/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scroller.current,
    estimateSize: () => ESTIMATED_ROW_PX,
    overscan: 8,
    getItemKey: (index) => rows[index]?.id ?? index,
    measureElement: (element, entry, instance) => {
      const size = measureElement(element, entry, instance)

      if (size > 0) return size

      const index = instance.indexFromElement(element)

      return instance.measurementsCache[index]?.size ?? ESTIMATED_ROW_PX
    },
  })

  const previousOpenId = useRef(openId)

  useEffect(() => {
    const closed = previousOpenId.current !== null && openId === null

    previousOpenId.current = openId

    if (!closed || matchMedia(WIDE_SCREEN).matches) return

    const frame = requestAnimationFrame(() =>
      virtualizer.scrollToIndex(cursor, { align: 'start' })
    )

    return () => cancelAnimationFrame(frame)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [openId])

  useImperativeHandle(ref, () => ({
    reveal: (index) => {
      const element = scroller.current

      if (element === null) return

      const drawn = virtualizer
        .getVirtualItems()
        .some((item) => item.index === index)

      const item = virtualizer.measurementsCache[index]

      if (!drawn || item === undefined) {
        virtualizer.scrollToIndex(index, { align: 'center' })

        return
      }

      const top = element.scrollTop + REVEAL_TOP_PX
      const bottom = element.scrollTop + element.clientHeight - REVEAL_BOTTOM_PX

      if (item.start < top) {
        element.scrollTo({ top: item.start - REVEAL_TOP_PX })

        return
      }

      if (item.end > bottom) {
        element.scrollTo({
          top: item.end - element.clientHeight + REVEAL_BOTTOM_PX,
        })
      }
    },

    halfPage: (from, direction) => {
      const element = scroller.current
      const last = direction === 1 ? rows.length - 1 : 0

      if (element === null) return last

      const half = (element.clientHeight / 2) * direction
      const start = virtualizer.measurementsCache[from]?.start ?? 0
      const target = virtualizer.getVirtualItemForOffset(start + half)

      element.scrollBy({ top: half })

      return target?.index ?? last
    },
  }))

  return (
    <div
      ref={scroller}
      data-scroll-restoration-id={`list-${listKey}`}
      className="min-h-0 flex-1 overflow-y-auto"
    >
      <ul
        aria-label="Unread articles"
        className="relative"
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map((item) => {
          const row = rows[item.index]

          if (row === undefined) return null

          return (
            <ArticleListItem
              key={row.id}
              row={row}
              index={item.index}
              setSize={rows.length}
              offset={item.start}
              measureRef={virtualizer.measureElement}
              open={openId === row.id}
              cursor={item.index === cursor}
              now={now}
              showFeed={showFeed}
              confirming={askingId === row.id}
              onAskAbove={() => setAskingId(row.id)}
              actions={rowActions}
            />
          )
        })}
      </ul>
    </div>
  )
}
