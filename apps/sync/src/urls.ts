export const webUrl = (raw: string, base?: string): string | null => {
  try {
    const url = new URL(raw.trim(), base)

    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null

    return url.href
  } catch {
    return null
  }
}

export const normalizeFeedUrl = (input: string): string | null => {
  const trimmed = input.trim()

  if (trimmed === '') return null

  const hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(trimmed)

  return webUrl(hasScheme ? trimmed : `https://${trimmed}`)
}
