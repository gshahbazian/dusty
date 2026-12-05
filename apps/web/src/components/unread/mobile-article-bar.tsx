import {
  ArrowLeftIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleDotIcon,
} from 'lucide-react'

import { Button } from '#/components/ui/button'

export function MobileArticleBar({
  read,
  onBack,
  onPrevious,
  onNext,
  onMarkRead,
  onMarkUnread,
}: {
  read: boolean
  onBack: () => void
  onPrevious: (() => void) | null
  onNext: (() => void) | null
  onMarkRead: () => void
  onMarkUnread: () => void
}) {
  return (
    <div className="bg-background fixed inset-x-0 bottom-0 z-20 grid grid-cols-4 justify-items-center border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
      <Button
        variant="ghost"
        onClick={onBack}
        aria-label="Back to the list"
        className="size-11"
      >
        <ArrowLeftIcon className="size-5" />
      </Button>
      <Button
        variant="ghost"
        onClick={onPrevious ?? undefined}
        disabled={onPrevious === null}
        aria-label="Previous article"
        className="size-11"
      >
        <ChevronUpIcon className="size-5" />
      </Button>
      <Button
        variant="ghost"
        onClick={onNext ?? undefined}
        disabled={onNext === null}
        aria-label="Next article"
        className="size-11"
      >
        <ChevronDownIcon className="size-5" />
      </Button>
      <Button
        variant="ghost"
        onClick={read ? onMarkUnread : onMarkRead}
        aria-label={read ? 'Mark unread' : 'Mark read'}
        className="size-11"
      >
        {read ? (
          <CircleDotIcon className="size-5" />
        ) : (
          <CheckIcon className="size-5" />
        )}
      </Button>
    </div>
  )
}
