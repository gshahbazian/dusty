import { describe, expect, test } from 'vitest'

import { BINDINGS, keyLabel } from '#/components/keyboard/keymap'
import {
  cursorIndex,
  feedFromPath,
  moveCursor,
  neighborFeed,
} from '#/components/unread/cursor'

describe('keymap', () => {
  test('the overlay writes keys as typed, vim style', () => {
    const labels = new Map(
      BINDINGS.map((binding) => [
        binding.command,
        binding.keys.map(keyLabel).join(' '),
      ])
    )

    expect(Object.fromEntries(labels)).toMatchObject({
      down: 'j',
      scrollDown: '↓',
      pageDown: 'Space',
      pageUp: 'Shift-Space',
      first: 'gg',
      last: 'G',
      halfPageDown: 'Ctrl-d',
      open: 'Enter',
      close: 'Esc q',
      markAllAbove: 'A',
      refresh: 'r',
      showNewArticles: 'R',
      nextFeed: ']',
      goToAllUnread: 'ga',
      help: '?',
    })
  })

  test('no two bindings share keys', () => {
    const keys = BINDINGS.flatMap((binding) =>
      binding.keys.map((hotkey) => JSON.stringify(hotkey))
    )

    expect(new Set(keys).size).toBe(keys.length)
  })

  test('no sequence starts with a bound chord, which would fire first', () => {
    const hotkeys = BINDINGS.flatMap((binding) => binding.keys)

    const chords = new Set(
      hotkeys.flatMap((hotkey) =>
        Array.isArray(hotkey) ? [] : [JSON.stringify(hotkey)]
      )
    )

    const firstSteps = hotkeys.flatMap((hotkey) =>
      Array.isArray(hotkey) ? [JSON.stringify(hotkey[0])] : []
    )

    expect(firstSteps.filter((step) => chords.has(step))).toEqual([])
  })
})

describe('cursor', () => {
  const rows = [{ id: 10 }, { id: 11 }, { id: 12 }]

  test('sits on its article, or the top if the list lost it', () => {
    expect(cursorIndex(rows, 12)).toBe(2)
    expect(cursorIndex(rows, 99)).toBe(0)
    expect(cursorIndex(rows, null)).toBe(0)
    expect(cursorIndex([], 10)).toBe(-1)
  })

  test('moves stop at the ends', () => {
    expect(moveCursor(0, 1, 3)).toBe(1)
    expect(moveCursor(1, 50, 3)).toBe(2)
    expect(moveCursor(1, -50, 3)).toBe(0)
  })

  test('the list a path shows', () => {
    expect(feedFromPath('/feeds/12')).toBe(12)
    expect(feedFromPath('/')).toBeNull()
    expect(feedFromPath('/settings')).toBeNull()
  })

  test('] and [ walk the sidebar and stop at the ends', () => {
    const order = [null, 4, 7]

    expect(neighborFeed(order, null, 1)).toBe(4)
    expect(neighborFeed(order, 4, 1)).toBe(7)
    expect(neighborFeed(order, 7, 1)).toBeUndefined()
    expect(neighborFeed(order, 4, -1)).toBeNull()
    expect(neighborFeed(order, null, -1)).toBeUndefined()
  })
})
