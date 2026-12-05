import { cn } from 'cn'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { backdropQuery } from '#/lib/queries'
import { FALLBACK_BACKDROP, localDay } from '#/lib/backdrop'

export function EmptyPane() {
  const [day] = useState(() => localDay(new Date()))
  const { data, isError, isFetchedAfterMount } = useQuery(backdropQuery(day))

  const backdrop = isError ? FALLBACK_BACKDROP : data

  if (backdrop === undefined) return null

  return (
    <figure className="flex h-full items-center justify-center p-8">
      <div
        className="w-full max-w-[29rem] overflow-hidden rounded-lg has-[img[data-failed]]:hidden"
        style={{ backgroundColor: backdrop.color ?? undefined }}
      >
        <img
          src={backdrop.imageUrl}
          alt={backdrop.alt}
          referrerPolicy="no-referrer"
          decoding="async"
          onLoad={(event) => {
            event.currentTarget.dataset.loaded = 'true'
          }}
          onError={(event) => {
            event.currentTarget.dataset.failed = 'true'
          }}
          className={cn(
            'aspect-[3/2] w-full rounded-lg object-cover',
            isFetchedAfterMount &&
              'opacity-0 transition-opacity duration-500 data-loaded:opacity-100'
          )}
        />
      </div>
    </figure>
  )
}
