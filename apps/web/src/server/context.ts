import type { WebEnv } from '~/alchemy.run'
import type { Viewer } from '#/server/auth/index'

export interface RequestContext {
  readonly viewer: Viewer
  readonly logoutUrl: string
  readonly nonce: string
  readonly env: WebEnv
  readonly waitUntil: (promise: Promise<unknown>) => void
}

declare module '@tanstack/react-start' {
  interface Register {
    server: { requestContext: RequestContext }
  }
}
