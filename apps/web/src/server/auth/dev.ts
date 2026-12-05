import type { AuthProvider, Viewer } from '#/server/auth/types'

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

export const createDevAuth = (ownerEmail: string): AuthProvider => {
  const viewer: Viewer = {
    kind: 'owner',
    email: ownerEmail.trim().toLowerCase(),
  }

  const identify = async (request: Request): Promise<Viewer | null> =>
    LOCAL_HOSTS.has(new URL(request.url).hostname) ? viewer : null

  return { identify, logoutUrl: '/' }
}
