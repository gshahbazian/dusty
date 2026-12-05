import { cn } from 'cn'

import { buttonVariants } from '#/components/ui/button'

export function AccountSection({
  email,
  logoutUrl,
}: {
  email: string
  logoutUrl: string
}) {
  return (
    <div className="flex flex-col items-start gap-4">
      <dl className="flex flex-col gap-1 text-sm">
        <dt className="font-semibold">Email</dt>
        <dd className="text-muted-foreground">{email}</dd>
      </dl>
      <a
        href={logoutUrl}
        className={cn(buttonVariants({ variant: 'outline' }), 'w-fit')}
      >
        Log out
      </a>
    </div>
  )
}
