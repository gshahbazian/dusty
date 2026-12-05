export const mayBeAsset = (pathname: string): boolean =>
  !pathname.startsWith('/_serverFn/')

export const withAssetCaching = (
  request: Request,
  response: Response
): Response => {
  if (!response.ok && response.status !== 304) return response

  if (!new URL(request.url).pathname.startsWith('/assets/')) return response

  const cached = new Response(response.body, response)

  cached.headers.set('Cache-Control', 'public, max-age=31536000, immutable')

  return cached
}
