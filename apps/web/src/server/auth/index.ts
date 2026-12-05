import { createAccessAuth } from '#/server/auth/access'
import { createDevAuth } from '#/server/auth/dev'
import type { AuthProvider, Viewer } from '#/server/auth/types'

export type { AuthProvider, Viewer }

export { createAccessAuth, createDevAuth }

export interface AuthEnv {
  readonly AUTH_MODE?: string
  readonly OWNER_EMAIL?: string
  readonly ACCESS_TEAM_DOMAIN?: string
  readonly ACCESS_AUD?: string
}

export const denyAll: AuthProvider = {
  identify: async () => null,
  logoutUrl: '/',
}

export const authFromEnv = (env: AuthEnv): AuthProvider => {
  const { AUTH_MODE, OWNER_EMAIL, ACCESS_TEAM_DOMAIN, ACCESS_AUD } = env

  if (OWNER_EMAIL === undefined || OWNER_EMAIL === '') return denyAll

  if (AUTH_MODE === 'access' && ACCESS_TEAM_DOMAIN && ACCESS_AUD) {
    return createAccessAuth({
      teamDomain: ACCESS_TEAM_DOMAIN,
      audience: ACCESS_AUD,
      ownerEmail: OWNER_EMAIL,
    })
  }

  if (AUTH_MODE === 'dev') return createDevAuth(OWNER_EMAIL)

  return denyAll
}
