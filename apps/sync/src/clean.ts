import { isTag, isText, type ChildNode, type Element } from 'domhandler'
import { DomUtils, parseDocument } from 'htmlparser2'

const ALLOWED: ReadonlyMap<string, ReadonlySet<string>> = new Map(
  Object.entries({
    a: ['href', 'title'],
    abbr: ['title'],
    b: [],
    blockquote: [],
    br: [],
    caption: [],
    cite: [],
    code: [],
    dd: [],
    del: [],
    div: [],
    dl: [],
    dt: [],
    em: [],
    figcaption: [],
    figure: [],
    h1: [],
    h2: [],
    h3: [],
    h4: [],
    h5: [],
    h6: [],
    hr: [],
    i: [],
    img: ['src', 'alt', 'title', 'width', 'height'],
    ins: [],
    li: [],
    mark: [],
    ol: ['start'],
    p: [],
    pre: [],
    q: [],
    s: [],
    small: [],
    span: [],
    strong: [],
    sub: [],
    sup: [],
    table: [],
    tbody: [],
    td: ['colspan', 'rowspan'],
    tfoot: [],
    th: ['colspan', 'rowspan'],
    thead: [],
    time: ['datetime'],
    tr: [],
    u: [],
    ul: [],
  }).map(([tag, attributes]) => [tag, new Set(attributes)])
)

const DROPPED = new Set([
  'script',
  'style',
  'noscript',
  'template',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'svg',
  'math',
  'form',
  'textarea',
  'select',
  'button',
  'head',
  'title',
  'xmp',
  'plaintext',
  'noembed',
  'noframes',
])

const LINK_PROTOCOLS = new Set(['http:', 'https:', 'mailto:'])
const IMAGE_PROTOCOLS = new Set(['http:', 'https:'])

const urlProtocols = (
  tag: string,
  name: string
): ReadonlySet<string> | null => {
  if (tag === 'a' && name === 'href') return LINK_PROTOCOLS

  if (tag === 'img' && name === 'src') return IMAGE_PROTOCOLS

  return null
}

const safeUrl = (
  raw: string,
  base: string | null,
  protocols: ReadonlySet<string>
): string | null => {
  try {
    const url = new URL(raw.trim(), base ?? undefined)

    if (!protocols.has(url.protocol)) return null

    return url.href
  } catch {
    return null
  }
}

const allowedAttributes = (
  element: Element,
  allowed: ReadonlySet<string>,
  base: string | null
): Element['attribs'] => {
  const kept: Element['attribs'] = {}

  for (const [name, value] of Object.entries(element.attribs)) {
    if (!allowed.has(name)) continue

    const protocols = urlProtocols(element.name, name)

    if (protocols === null) {
      kept[name] = value
      continue
    }

    const url = safeUrl(value, base, protocols)

    if (url !== null) kept[name] = url
  }

  return kept
}

const unwrap = (element: Element): void => {
  for (const child of element.children.slice()) {
    DomUtils.prepend(element, child)
  }

  DomUtils.removeElement(element)
}

const sanitize = (nodes: readonly ChildNode[], base: string | null): void => {
  for (const node of nodes.slice()) {
    if (isText(node)) continue

    if (!isTag(node)) {
      DomUtils.removeElement(node)
      continue
    }

    const tag = node.name.toLowerCase()

    if (DROPPED.has(tag)) {
      DomUtils.removeElement(node)
      continue
    }

    sanitize(node.children, base)

    const allowed = ALLOWED.get(tag)

    if (allowed === undefined) {
      unwrap(node)
      continue
    }

    node.attribs = allowedAttributes(node, allowed, base)
  }
}

const parse = (html: string) =>
  parseDocument(html, { decodeEntities: true, lowerCaseTags: true })

export const cleanHtml = (html: string, base: string | null): string => {
  const document = parse(html)

  sanitize(document.children, base)

  return DomUtils.getOuterHTML(document, { encodeEntities: 'utf8' }).trim()
}

const BLOCKS = new Set([
  'address',
  'article',
  'aside',
  'blockquote',
  'br',
  'dd',
  'div',
  'dl',
  'dt',
  'figcaption',
  'figure',
  'footer',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'header',
  'hr',
  'li',
  'ol',
  'p',
  'pre',
  'section',
  'table',
  'td',
  'th',
  'tr',
  'ul',
])

const textOf = (nodes: readonly ChildNode[]): string =>
  nodes
    .map((node) => {
      if (isText(node)) return node.data

      if (!isTag(node)) return ''

      const inner = textOf(node.children)

      return BLOCKS.has(node.name) ? `${inner} ` : inner
    })
    .join('')

export const toPlainText = (html: string): string => {
  const document = parse(html)

  sanitize(document.children, null)

  return textOf(document.children).replaceAll(/\s+/g, ' ').trim()
}

const EXCERPT_LENGTH = 280

export const excerptOf = (html: string): string | null => {
  const text = toPlainText(html)

  if (text === '') return null

  if (text.length <= EXCERPT_LENGTH) return text

  const cut = text.slice(0, EXCERPT_LENGTH)
  const lastSpace = cut.lastIndexOf(' ')
  const end = lastSpace > EXCERPT_LENGTH / 2 ? lastSpace : EXCERPT_LENGTH

  return `${cut.slice(0, end).trimEnd()}…`
}
