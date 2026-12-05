import { Link } from '@tanstack/react-router'

const SECTIONS = [
  { to: '/settings', label: 'Subscriptions' },
  { to: '/settings/import', label: 'Import' },
  { to: '/settings/account', label: 'Account' },
] as const

export function SettingsNav() {
  return (
    <nav
      aria-label="Settings sections"
      className="-mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:w-40 sm:shrink-0 sm:flex-col sm:overflow-visible sm:px-0"
    >
      {SECTIONS.map((section) => (
        <Link
          key={section.to}
          to={section.to}
          activeOptions={{ exact: true, includeSearch: false }}
          className="text-muted-foreground hover:bg-muted hover:text-foreground data-[status=active]:bg-muted data-[status=active]:text-foreground focus-visible:ring-ring/50 flex shrink-0 items-center px-3 py-1.5 text-sm whitespace-nowrap outline-none focus-visible:ring-1 data-[status=active]:font-medium pointer-coarse:min-h-11"
        >
          {section.label}
        </Link>
      ))}
    </nav>
  )
}
