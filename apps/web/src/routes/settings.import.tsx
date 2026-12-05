import { createFileRoute, useRouter } from '@tanstack/react-router'

import { OpmlImport } from '#/components/subscriptions/opml-import'

export const Route = createFileRoute('/settings/import')({
  component: Import,
})

function Import() {
  const router = useRouter()

  return (
    <>
      <h1 className="sr-only">Import</h1>
      <OpmlImport onImported={() => void router.invalidate()} />
    </>
  )
}
