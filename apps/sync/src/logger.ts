import * as Logger from 'effect/Logger'

const jsonLogger = Logger.withLeveledConsole(
  Logger.map(Logger.formatStructured, (entry) => {
    const message: unknown =
      Array.isArray(entry.message) && entry.message.length === 1
        ? entry.message[0]
        : entry.message

    return JSON.stringify({
      message,
      level: entry.level,
      ...entry.annotations,
      cause: entry.cause,
    })
  })
)

export const JsonLoggerLive = Logger.layer([jsonLogger])
