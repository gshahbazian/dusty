import type {
  Hotkey,
  HotkeyChord,
  HotkeySequence,
} from '@tanstack/react-hotkeys'

/**
 * Every keyboard shortcut, in one table. Key handling and the `?` overlay
 * both read it, so the overlay is always the truth about what is bound.
 * Keys are TanStack Hotkeys' syntax: a capital letter needs its `Shift+`.
 */
export type Command =
  | 'down'
  | 'up'
  | 'scrollDown'
  | 'scrollUp'
  | 'pageDown'
  | 'pageUp'
  | 'first'
  | 'last'
  | 'halfPageDown'
  | 'halfPageUp'
  | 'open'
  | 'close'
  | 'openOriginal'
  | 'toggleRead'
  | 'markAllAbove'
  | 'undo'
  | 'refresh'
  | 'showNewArticles'
  | 'nextFeed'
  | 'previousFeed'
  | 'goToAllUnread'
  | 'goToSettings'
  | 'help'

export interface Binding {
  readonly command: Command
  /** Each way to type it: a chord (`'Control+D'`) or a sequence (`['G', 'G']`). */
  readonly keys: readonly Hotkey[]
  /** What it does on a list. */
  readonly list: string
  /** What it does with an article open, when that differs. */
  readonly article?: string
  /** Works on every page (the app binds it), not just a list. */
  readonly everywhere?: boolean
}

export const BINDINGS: readonly Binding[] = [
  {
    command: 'down',
    keys: ['J'],
    list: 'Next row',
    article: 'Open the next article',
  },
  {
    command: 'up',
    keys: ['K'],
    list: 'Previous row',
    article: 'Open the previous article',
  },
  {
    command: 'scrollDown',
    keys: ['ArrowDown'],
    list: 'Next row',
    article: 'Scroll the article down',
  },
  {
    command: 'scrollUp',
    keys: ['ArrowUp'],
    list: 'Previous row',
    article: 'Scroll the article up',
  },
  {
    command: 'pageDown',
    keys: ['Space'],
    list: 'Half a page down',
    article: 'Scroll the article a page down',
  },
  {
    command: 'pageUp',
    keys: ['Shift+Space'],
    list: 'Half a page up',
    article: 'Scroll the article a page up',
  },
  { command: 'first', keys: [['G', 'G']], list: 'First row' },
  { command: 'last', keys: ['Shift+G'], list: 'Last row' },
  {
    command: 'halfPageDown',
    keys: ['Control+D'],
    list: 'Half a page down',
    article: 'Scroll the article half a page down',
  },
  {
    command: 'halfPageUp',
    keys: ['Control+U'],
    list: 'Half a page up',
    article: 'Scroll the article half a page up',
  },
  {
    command: 'open',
    keys: ['Enter'],
    list: 'Open the article',
    article: 'Nothing (already open)',
  },
  {
    command: 'close',
    keys: ['Escape', 'Q'],
    list: 'Nothing (no article open)',
    article: 'Close the article',
  },
  {
    command: 'openOriginal',
    keys: ['O'],
    list: 'Open the original page in a new tab',
  },
  { command: 'toggleRead', keys: ['M'], list: 'Mark read or unread' },
  {
    command: 'markAllAbove',
    keys: ['Shift+A'],
    list: 'Mark all above as read',
  },
  { command: 'undo', keys: ['U'], list: 'Undo the last mark' },
  { command: 'refresh', keys: ['R'], list: 'Refresh' },
  {
    command: 'showNewArticles',
    keys: ['Shift+R'],
    list: 'Load new articles (reload the list, without a sync)',
  },
  { command: 'nextFeed', keys: [']'], list: 'Next feed' },
  { command: 'previousFeed', keys: ['['], list: 'Previous feed' },
  {
    command: 'goToAllUnread',
    everywhere: true,
    keys: [['G', 'A']],
    list: 'Go to all unread',
  },
  {
    command: 'goToSettings',
    everywhere: true,
    keys: [['G', 'S']],
    list: 'Go to settings',
  },
  {
    command: 'help',
    keys: ['?'],
    list: 'Show these shortcuts',
    everywhere: true,
  },
]

/** What a page can do right now; a command left out lets its keys through. */
export type Commands = Partial<Record<Command, () => void>>

const STEP_LABELS = new Map<HotkeyChord, string>([
  ['Escape', 'Esc'],
  ['ArrowDown', '↓'],
  ['ArrowUp', '↑'],
  ['Shift+Space', 'Shift-Space'],
])

/** One key as the overlay writes it: `j`, `G`, `Ctrl-d`, `Esc`. */
const stepLabel = (step: HotkeyChord): string => {
  const named = STEP_LABELS.get(step)

  if (named !== undefined) return named

  if (step.startsWith('Control+')) {
    return `Ctrl-${step.slice('Control+'.length).toLowerCase()}`
  }

  // A shifted letter is just the capital: `G`, `A`, `R`.
  if (step.startsWith('Shift+')) return step.slice('Shift+'.length)

  return step.length === 1 ? step.toLowerCase() : step
}

// `Array.isArray` doesn't narrow a readonly array.
const isSequence = (hotkey: Hotkey): hotkey is HotkeySequence =>
  Array.isArray(hotkey)

/** How a binding is written in the overlay and the hint: `gg`, `Ctrl-d`. */
export const keyLabel = (hotkey: Hotkey): string => {
  if (isSequence(hotkey)) return hotkey.map(stepLabel).join('')

  return stepLabel(hotkey)
}
