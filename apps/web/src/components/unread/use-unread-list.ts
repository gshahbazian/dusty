import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import type { ArticleRow } from '@dusty/db'

import {
  markArticleUnread,
  markArticlesRead,
  undoMarkArticlesRead,
} from '#/server/articles'
import { articleQuery } from '#/lib/queries'
import {
  articles,
  idsAbove,
  isRead,
  readWhenLoaded,
  withRead,
  type ReadOverrides,
} from '#/components/unread/list-state'

export type Notice =
  | {
      readonly kind: 'marked'
      readonly text: string
      readonly actionId: string
    }
  | { readonly kind: 'info'; readonly text: string }
  | { readonly kind: 'error'; readonly text: string }

interface MarkRead {
  readonly ids: readonly number[]
  readonly snapshotAt: number | null
  readonly describe: (count: number) => string
}

export function useUnreadList(
  rows: readonly ArticleRow[],
  snapshotAt: number,
  openId: number | null
) {
  const queryClient = useQueryClient()
  const [overrides, setOverrides] = useState<ReadOverrides>(new Map())
  const [notice, setNotice] = useState<Notice | null>(null)
  const [lastActionId, setLastActionId] = useState<string | null>(null)

  const loadedRead = readWhenLoaded(rows)

  useQuery({ ...articleQuery(openId ?? 0), enabled: openId !== null })

  const listed = new Set(rows.map((row) => row.id))

  const apply = (ids: readonly number[], read: boolean) => {
    setOverrides((current) => withRead(current, ids, read))

    const readAt = read ? Date.now() : null

    for (const id of ids) {
      queryClient.setQueryData(articleQuery(id).queryKey, (article) =>
        article ? { ...article, readAt } : article
      )
    }
  }

  const failed = (what: string) =>
    setNotice({ kind: 'error', text: `${what} Nothing was changed.` })

  const markRead = useMutation({
    mutationFn: (mark: MarkRead) =>
      markArticlesRead({
        data: { ids: [...mark.ids], snapshotAt: mark.snapshotAt },
      }),
    onSuccess: ({ actionId, changed }, mark) => {
      apply(changed, true)

      if (changed.length === 0) {
        setNotice({ kind: 'info', text: 'Already read; nothing to change.' })

        return
      }

      setNotice({
        kind: 'marked',
        text: mark.describe(changed.length),
        actionId,
      })
      setLastActionId(actionId)
    },
    onError: () => failed("Couldn't mark that read."),
  })

  const markOpened = useMutation({
    mutationFn: (id: number) =>
      markArticlesRead({ data: { ids: [id], snapshotAt: null } }),
    onSuccess: (_result, id) => apply([id], true),
    onError: () => failed("Couldn't mark the article read."),
  })

  const markUnread = useMutation({
    mutationFn: (id: number) => markArticleUnread({ data: { id } }),
    onSuccess: ({ changed }, id) => {
      if (changed) apply([id], false)
      setNotice(null)
    },
    onError: () => failed("Couldn't mark that unread."),
  })

  const undo = useMutation({
    mutationFn: (actionId: string) =>
      undoMarkArticlesRead({ data: { actionId } }),
    onSuccess: ({ restored }, actionId) => {
      apply(restored, false)
      setLastActionId((last) => (last === actionId ? null : last))
      setNotice({
        kind: 'info',
        text: `Undone: ${articles(restored.length)} unread again.`,
      })
    },
    onError: () => failed("Couldn't undo."),
  })

  const isReadNow = (id: number): boolean => {
    if (overrides.has(id) || listed.has(id)) {
      return isRead(overrides, id, loadedRead)
    }

    const cached = queryClient.getQueryData(articleQuery(id).queryKey)

    return (cached?.readAt ?? null) !== null
  }

  return {
    overrides,
    notice,
    busy: markRead.isPending || markUnread.isPending || undo.isPending,
    isRead: isReadNow,
    dismissNotice: () => setNotice(null),
    say: (text: string) => setNotice({ kind: 'info', text }),
    fail: (text: string) => setNotice({ kind: 'error', text }),

    markOneRead: (id: number) =>
      markRead.mutate({
        ids: [id],
        snapshotAt: null,
        describe: () => 'Marked read.',
      }),

    markOpenedRead: (id: number) => {
      if (!isReadNow(id)) markOpened.mutate(id)
    },

    markAllAbove: (chosenId: number) =>
      markRead.mutate({
        ids: idsAbove(rows, chosenId),
        snapshotAt,
        describe: (count) => `Marked ${articles(count)} above as read.`,
      }),

    markOneUnread: (id: number) => markUnread.mutate(id),

    undo: (actionId: string) => undo.mutate(actionId),

    undoLast: () => {
      if (lastActionId === null) {
        setNotice({ kind: 'info', text: 'Nothing to undo.' })

        return
      }

      undo.mutate(lastActionId)
    },
  }
}
