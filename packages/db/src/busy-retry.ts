const BUDGET_MS = 10_000
const BASE_DELAY_MS = 15
const MAX_DELAY_MS = 250
const RETRYABLE = /SQLITE_BUSY|Failed to get session commit token/

export const retryBusy = async <T>(
  run: () => Promise<T>,
  budgetMs = BUDGET_MS
): Promise<T> => {
  const giveUpAt = Date.now() + budgetMs

  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run()
    } catch (error) {
      const busy =
        error instanceof Error &&
        RETRYABLE.test(`${error.message} ${String(error.cause)}`)

      if (!busy || Date.now() >= giveUpAt) throw error

      const backoff = Math.min(BASE_DELAY_MS * 2 ** attempt, MAX_DELAY_MS)

      const delay = Math.min(
        backoff * (0.5 + Math.random()),
        giveUpAt - Date.now()
      )

      await new Promise((resolve) => {
        setTimeout(resolve, Math.max(delay, 0))
      })
    }
  }
}

const originals = new WeakMap<D1PreparedStatement, D1PreparedStatement>()

const wrapStatement = (statement: D1PreparedStatement): D1PreparedStatement => {
  function raw<T = unknown[]>(options: {
    columnNames: true
  }): Promise<[string[], ...T[]]>
  function raw<T = unknown[]>(options?: { columnNames?: false }): Promise<T[]>
  function raw(options?: { readonly columnNames?: boolean }) {
    return retryBusy(() =>
      options?.columnNames === true
        ? statement.raw({ columnNames: true })
        : statement.raw()
    )
  }

  const wrapped: D1PreparedStatement = {
    bind: (...values) => wrapStatement(statement.bind(...values)),
    first: <T>(column?: string) =>
      retryBusy(() =>
        column === undefined ? statement.first<T>() : statement.first<T>(column)
      ),
    run: <T>() => retryBusy(() => statement.run<T>()),
    all: <T>() => retryBusy(() => statement.all<T>()),
    raw,
  }

  originals.set(wrapped, statement)

  return wrapped
}

export const withBusyRetry = (d1: D1Database): D1Database => ({
  prepare: (query) => wrapStatement(d1.prepare(query)),
  batch: (statements) =>
    retryBusy(() =>
      d1.batch(
        statements.map((statement) => originals.get(statement) ?? statement)
      )
    ),
  exec: (query) => retryBusy(() => d1.exec(query)),
  withSession: (constraintOrBookmark) => d1.withSession(constraintOrBookmark),
  dump: () => d1.dump(),
})
