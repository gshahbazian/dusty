import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

import type { ArticleRow } from '@dusty/db'

import type { ArticleListHandle } from '#/components/unread/article-list'
import { articleQuery } from '#/lib/queries'

export function useListNavigation(nav: {
  rows: readonly ArticleRow[]
  cursor: number
  openId: number | null
  onCursor: (id: number) => void
  onOpenArticle: (id: number) => void
  markOpenedRead: (id: number) => void
}) {
  const { rows } = nav
  const queryClient = useQueryClient()
  const listRef = useRef<ArticleListHandle>(null)

  const [announcement, setAnnouncement] = useState('')

  const reveal = (index: number) => listRef.current?.reveal(index)

  useEffect(() => {
    if (nav.cursor > 0) reveal(nav.cursor)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const moveTo = (index: number) => {
    const row = rows[index]

    if (row === undefined) return

    nav.onCursor(row.id)
    reveal(index)
    setAnnouncement(
      `${index + 1} of ${rows.length}: ${row.title ?? 'Untitled'}`
    )
  }

  const open = (index: number) => {
    const row = rows[index]

    if (row === undefined) return

    nav.onCursor(row.id)
    reveal(index)

    if (row.id === nav.openId) return

    nav.onOpenArticle(row.id)
    nav.markOpenedRead(row.id)

    for (const near of [rows[index - 1], rows[index + 1]]) {
      if (near !== undefined) {
        void queryClient.prefetchQuery(articleQuery(near.id))
      }
    }
  }

  return { listRef, announcement, moveTo, open }
}
