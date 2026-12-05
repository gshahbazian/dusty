import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'
import {
  createRemoteJWKSet,
  errors,
  jwtVerify,
  type JWTVerifyGetKey,
} from 'jose'

import type { AuthProvider, Viewer } from '#/server/auth/types'

export interface AccessAuthOptions {
  readonly teamDomain: string
  readonly audience: string
  readonly ownerEmail: string
  readonly keys?: JWTVerifyGetKey
}

const ACCESS_JWT_HEADER = 'cf-access-jwt-assertion'

const deny = (reason: string): null => {
  console.warn(JSON.stringify({ message: 'auth denied', reason }))

  return null
}

const decodeClaims = Schema.decodeUnknownOption(
  Schema.Struct({ email: Schema.String })
)

export const createAccessAuth = (options: AccessAuthOptions): AuthProvider => {
  const issuer = options.teamDomain.replace(/\/+$/, '')

  const keys =
    options.keys ??
    createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`))

  const ownerEmail = options.ownerEmail.trim().toLowerCase()

  const { audience } = options

  const identify = async (request: Request): Promise<Viewer | null> => {
    const token = request.headers.get(ACCESS_JWT_HEADER)

    if (token === null || token === '') return deny('no Access token header')

    try {
      const { payload } = await jwtVerify(token, keys, {
        issuer,
        audience,
        algorithms: ['RS256'],
      })

      const claims = decodeClaims(payload)

      if (Option.isNone(claims)) return deny('token has no email claim')

      if (claims.value.email.toLowerCase() !== ownerEmail) {
        return deny('token email is not the owner')
      }

      return { kind: 'owner', email: ownerEmail }
    } catch (error) {
      if (error instanceof errors.JWTClaimValidationFailed) {
        return deny(`token claim '${error.claim}' failed: ${error.reason}`)
      }

      if (error instanceof errors.JOSEError) {
        return deny(`token rejected: ${error.code}`)
      }

      return deny('token check failed')
    }
  }

  return { identify, logoutUrl: '/cdn-cgi/access/logout' }
}
