import type { ArticleRow } from '@dusty/db'

import type { Commands } from '#/components/keyboard/keymap'
import { moveCursor } from '#/components/unread/cursor'

const ARTICLE_STEP_PX = 64

export interface Neighbors {
  readonly previous: (() => void) | null
  readonly next: (() => void) | null
}

export function articleNeighbors(
  rows: readonly ArticleRow[],
  cursor: number,
  openId: number | null,
  open: (index: number) => void
): Neighbors {
  if (openId === null || rows.length === 0) {
    return { previous: null, next: null }
  }

  if (rows[cursor]?.id !== openId) {
    return { previous: null, next: () => open(0) }
  }

  return {
    previous: cursor > 0 ? () => open(cursor - 1) : null,
    next: cursor < rows.length - 1 ? () => open(cursor + 1) : null,
  }
}

export interface CommandList {
  readonly busy: boolean
  readonly isRead: (id: number) => boolean
  readonly say: (text: string) => void
  readonly undoLast: () => void
  readonly markOneRead: (id: number) => void
  readonly markOneUnread: (id: number) => void
  readonly markAllAbove: (id: number) => void
}

export function commandsFor(page: {
  rows: readonly ArticleRow[]
  cursor: number
  openId: number | null
  list: CommandList
  moveTo: (index: number) => void
  open: (index: number) => void
  refresh: () => void
  showNewArticles: () => void
  close: () => void
  goToFeed: (direction: 1 | -1) => void
  scrollArticle: (pixels: number) => void
  articleHeight: () => number
  halfPage: (direction: 1 | -1) => void
  openUrl: (url: string) => void
}): Commands {
  const { rows, cursor, list } = page
  const articleOpen = page.openId !== null
  const row = rows[cursor]

  const always: Commands = {
    refresh: page.refresh,
    showNewArticles: page.showNewArticles,
    undo: list.undoLast,
    nextFeed: () => page.goToFeed(1),
    previousFeed: () => page.goToFeed(-1),
    ...(articleOpen && { close: page.close }),
  }

  if (row === undefined) return always

  const scroll = (delta: number) => {
    if (articleOpen) {
      page.scrollArticle(ARTICLE_STEP_PX * delta)

      return
    }

    page.moveTo(moveCursor(cursor, delta, rows.length))
  }

  const step = (delta: number) => {
    if (articleOpen && row.id !== page.openId) {
      if (delta > 0) page.open(0)

      return
    }

    const index = moveCursor(cursor, delta, rows.length)

    if (articleOpen) {
      page.open(index)

      return
    }

    page.moveTo(index)
  }

  const whenIdle = (write: () => void) => () => {
    if (!list.busy) write()
  }

  const pageBy = (direction: 1 | -1, share: number) => {
    if (articleOpen) {
      page.scrollArticle(page.articleHeight() * share * direction)

      return
    }

    page.halfPage(direction)
  }

  return {
    ...always,
    down: () => step(1),
    up: () => step(-1),
    scrollDown: () => scroll(1),
    scrollUp: () => scroll(-1),
    first: () => page.moveTo(0),
    last: () => page.moveTo(rows.length - 1),
    halfPageDown: () => pageBy(1, 0.5),
    halfPageUp: () => pageBy(-1, 0.5),
    pageDown: () => pageBy(1, 0.9),
    pageUp: () => pageBy(-1, 0.9),
    open: () => page.open(cursor),
    openOriginal: () => {
      if (row.url === null) {
        list.say('This article has no original page.')

        return
      }

      page.openUrl(row.url)
    },
    undo: whenIdle(list.undoLast),
    toggleRead: whenIdle(() => {
      const id = page.openId ?? row.id

      if (list.isRead(id)) {
        list.markOneUnread(id)

        return
      }

      list.markOneRead(id)
    }),
    markAllAbove: whenIdle(() => {
      if (cursor === 0) {
        list.say('Nothing above this row.')

        return
      }

      list.markAllAbove(row.id)
    }),
  }
}
