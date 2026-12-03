import {
  useFormatForDisplay,
  useHotkeyRegistrations,
  useHotkeys,
} from '@tanstack/react-hotkeys'
import { useNavigate } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '#/components/ui/dialog'

import { BINDINGS, type Commands } from '#/components/keyboard/keymap'

/**
 * While a dialog (the `?` overlay) or a menu (a row's right-click menu) is
 * open, keys are its own: Esc closes it, not the article.
 */
const noOverlayOpen = () =>
  document.querySelector('[role="dialog"], [role="menu"]') === null

/**
 * Bind the table's keys: those that work `'everywhere'` (the app's) or the
 * rest (the `'page'`'s). `build` runs when a key is pressed, so every
 * command sees current state. A command it leaves out doesn't fire, and
 * its key goes to the browser instead (Space still scrolls).
 */
export function useCommands(
  which: 'everywhere' | 'page',
  build: () => Commands
) {
  useHotkeys(
    BINDINGS.filter(
      (binding) => (binding.everywhere === true) === (which === 'everywhere')
    ).flatMap((binding) =>
      binding.keys.map((hotkey) => ({
        hotkey,
        callback: () => build()[binding.command]?.(),
        options: {
          enabled: () =>
            noOverlayOpen() && build()[binding.command] !== undefined,
          meta: { name: binding.list },
        },
      }))
    )
  )
}

/**
 * The app's keyboard: the keys that work on every page (going to a page,
 * `?`), and the hint and overlay. TanStack Hotkeys does the listening:
 * sequences, and leaving fields and focused buttons alone.
 */
export function KeyboardShortcuts({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const [helpOpen, setHelpOpen] = useState(false)

  useCommands('everywhere', () => ({
    help: () => setHelpOpen(true),
    goToAllUnread: () => void navigate({ to: '/' }),
    goToSettings: () => void navigate({ to: '/settings' }),
  }))

  // `q` and `?` close the overlay too; Esc is the dialog's own. Bound only
  // while it is open, on top of the (then disabled) page's `q` and `?`.
  useHotkeys(
    helpOpen
      ? [
          { hotkey: 'Q', callback: () => setHelpOpen(false) },
          { hotkey: '?', callback: () => setHelpOpen(false) },
        ]
      : [],
    { conflictBehavior: 'allow' }
  )

  return (
    <>
      {children}
      <PendingKeys />
      <ShortcutsHelp open={helpOpen} onOpenChange={setHelpOpen} />
    </>
  )
}

/** The start of a sequence typed so far (`g`), until it ends or times out. */
function PendingKeys() {
  const registrations = useHotkeyRegistrations()
  const format = useFormatForDisplay()

  const pending = registrations.find(
    (registration) =>
      registration.kind === 'sequence' && registration.matchedStepCount > 0
  )

  if (pending?.kind !== 'sequence') return null

  return (
    <p
      aria-hidden="true"
      className="bg-primary text-primary-foreground fixed right-4 bottom-4 z-40 px-2 py-1 font-mono text-sm"
    >
      {format(pending.hotkey.slice(0, pending.matchedStepCount))}
    </p>
  )
}

/** The `?` overlay: every binding, straight from the table. */
function ShortcutsHelp({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const format = useFormatForDisplay()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
        </DialogHeader>
        <table className="w-full text-xs">
          <thead className="text-muted-foreground text-left">
            <tr>
              <th className="py-1 pr-3 font-normal">Keys</th>
              <th className="py-1 pr-3 font-normal">On a list</th>
              <th className="py-1 font-normal">With an article open</th>
            </tr>
          </thead>
          <tbody>
            {BINDINGS.map((binding) => (
              <tr key={binding.command} className="border-t">
                <td className="py-1.5 pr-3 whitespace-nowrap">
                  {binding.keys.map((hotkey) => (
                    <kbd
                      key={format(hotkey)}
                      className="mr-1 border px-1.5 font-mono"
                    >
                      {format(hotkey)}
                    </kbd>
                  ))}
                </td>
                <td className="py-1.5 pr-3">{binding.list}</td>
                <td className="text-muted-foreground py-1.5">
                  {binding.article ?? 'Same'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DialogContent>
    </Dialog>
  )
}
