import { describe, expect, test } from 'vitest'

import { mayBeAsset, withAssetCaching } from '#/server/asset-cache'

const cacheControl = (path: string, status = 200) =>
  withAssetCaching(
    new Request(`https://dusty.example.com${path}`),
    new Response(status === 304 ? null : 'body', {
      status,
      headers: { 'Cache-Control': 'public, max-age=0, must-revalidate' },
    })
  ).headers.get('Cache-Control')

describe('asset caching', () => {
  test('hashed build output is kept for a year, never revalidated', () => {
    expect(cacheControl('/assets/geist-latin-wght-normal-BgDaEnEv.woff2')).toBe(
      'public, max-age=31536000, immutable'
    )
    expect(cacheControl('/assets/styles-Ce3vqsJN.css')).toBe(
      'public, max-age=31536000, immutable'
    )
  })

  test('so is a 304, which is what a browser already holding it gets', () => {
    expect(cacheControl('/assets/styles-Ce3vqsJN.css', 304)).toBe(
      'public, max-age=31536000, immutable'
    )
  })

  test('files that keep their names, and failures, are left alone', () => {
    expect(cacheControl('/manifest.webmanifest')).toBe(
      'public, max-age=0, must-revalidate'
    )
    expect(cacheControl('/logo.svg')).toBe('public, max-age=0, must-revalidate')
    expect(cacheControl('/assets/gone-abc123.js', 500)).toBe(
      'public, max-age=0, must-revalidate'
    )
  })
})

describe('which paths may be static files', () => {
  test('server functions go straight to the app', () => {
    expect(mayBeAsset('/_serverFn/d11b6d308fa2c856d4f9aeef41be361c')).toBe(
      false
    )
  })

  test('everything else is looked up first', () => {
    expect(mayBeAsset('/assets/styles-Ce3vqsJN.css')).toBe(true)
    expect(mayBeAsset('/manifest.webmanifest')).toBe(true)
    expect(mayBeAsset('/')).toBe(true)
    expect(mayBeAsset('/@vite/client')).toBe(true)
  })
})
