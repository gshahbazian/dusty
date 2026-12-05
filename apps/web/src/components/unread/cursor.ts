export const cursorIndex = (
  rows: readonly { readonly id: number }[],
  cursorId: number | null
): number => {
  if (rows.length === 0) return -1

  const index = rows.findIndex((row) => row.id === cursorId)

  return index === -1 ? 0 : index
}

export const moveCursor = (index: number, delta: number, length: number) =>
  Math.min(Math.max(index + delta, 0), length - 1)

export const feedFromPath = (pathname: string): number | null => {
  const match = /^\/feeds\/(\d+)/.exec(pathname)

  return match === null ? null : Number(match[1])
}

export const neighborFeed = (
  order: readonly (number | null)[],
  current: number | null,
  direction: 1 | -1
): number | null | undefined => {
  const index = order.indexOf(current)

  if (index === -1) return undefined

  const next = index + direction

  if (next < 0 || next >= order.length) return undefined

  return order[next]
}
