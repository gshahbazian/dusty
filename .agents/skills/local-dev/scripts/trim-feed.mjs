import { readFile, writeFile } from 'node:fs/promises'

const [file, count = '10'] = process.argv.slice(2)
const keep = Number(count)
const body = await readFile(file, 'utf8')

const trimmed = file.endsWith('.json')
  ? (() => {
      const feed = JSON.parse(body)

      return `${JSON.stringify({ ...feed, items: feed.items.slice(0, keep) }, null, 2)}\n`
    })()
  : (() => {
      let seen = 0

      return body.replace(
        /\s*<(item|entry)(\s[^>]*)?>[\s\S]*?<\/\1>/g,
        (block) => (++seen <= keep ? block : '')
      )
    })()

await writeFile(file, trimmed)
