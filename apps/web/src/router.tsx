import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRouter } from '@tanstack/react-router'
import { getGlobalStartContext } from '@tanstack/react-start'

import { routeTree } from '#/routeTree.gen'

export function getRouter() {
  // Fetches and writes made from components (the lists come from route
  // loaders). Nothing refetches on its own: a list is a snapshot that only
  // a refresh replaces, so rows never move under the cursor.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
        retry: 1,
      },
      mutations: { retry: false },
    },
  })

  return createRouter({
    routeTree,
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
    scrollRestoration: true,
    // For navigations that use restoration, avoid carrying the reader's
    // current offset into a new history entry.
    scrollToTopSelectors: ['#article-pane'],
    // On the server, this request's CSP nonce, so every script the shell
    // renders may run. In the browser there is none to set.
    ssr: { nonce: getGlobalStartContext()?.nonce },
  })
}

declare module '@tanstack/react-router' {
  interface Register {
    router: ReturnType<typeof getRouter>
  }
}
