// Blocks injected code in content. Posts are rendered as raw HTML, so only the
// tags and attributes listed here may appear. Runs in `npm run build` (so a bad
// file cannot deploy) and in `npm run check`.
// Need something new? Add it here, after confirming it cannot run code.

import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { marked } from 'marked'

const TAGS = new Set(
  ('a blockquote br circle code dd del div dl dt em figcaption figure g h1 h2 h3 h4 h5 h6 hr li line ' +
    'ol p path polygon polyline pre rect span strong sub sup svg table tbody td text th thead tr tspan ul').split(' ')
)
const ATTRS = new Set(
  ('aria-hidden aria-label class cx cy d dx dy fill fill-opacity font-family font-size font-weight height href id ' +
    'letter-spacing opacity points r rel role rx ry start stroke stroke-dasharray stroke-linecap stroke-linejoin ' +
    'stroke-opacity stroke-width target text-anchor transform viewbox width x x1 x2 xmlns y y1 y2 align').split(' ')
)
// Web, mail, same-site and in-page links only. Anything else (javascript:, data:,
// or an entity-disguised scheme) fails.
const SAFE_URL = /^(https?:\/\/|mailto:|\/(?![/\\])|#)/i

// A browser ends a comment at "-->" or "--!>", and treats "<!-->" as already closed.
const COMMENT = /<!--(?!-?>)(?:(?!--!?>)[\s\S])*-->/y
const ATTR = /\s+([^\s"'=<>`/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/y
const TAG = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/y

export function problemsIn(markdown) {
  const found = []
  // The post page renders the text between chart markers separately.
  for (const part of markdown.split(/\[\[chart:[\w-]+\]\]/)) {
    const html = marked.parse(part)
    for (let i = html.indexOf('<'); i > -1; i = html.indexOf('<', i + 1)) {
      if (!/[a-zA-Z/!?]/.test(html[i + 1] || '')) continue // a plain "<" in text
      COMMENT.lastIndex = i
      const comment = COMMENT.exec(html)
      if (comment) {
        i += comment[0].length - 1
        continue
      }
      TAG.lastIndex = i
      const m = TAG.exec(html)
      if (!m) {
        found.push(`unreadable or unclosed HTML near "${html.slice(i, i + 40)}"`)
        continue
      }
      const [, closing, name, rest] = m
      i += m[0].length - 1
      if (!TAGS.has(name.toLowerCase())) found.push(`<${name}> is not allowed`)
      if (closing) continue
      const body = rest.replace(/\s*\/?$/, '')
      let at = 0
      while (at < body.length) {
        ATTR.lastIndex = at
        const a = ATTR.exec(body)
        if (!a) {
          found.push(`<${name}> has malformed attributes`)
          break
        }
        at = ATTR.lastIndex
        const key = a[1].toLowerCase()
        if (!ATTRS.has(key)) found.push(`attribute "${a[1]}" on <${name}> is not allowed`)
        if (key === 'href' && !SAFE_URL.test(a[2] ?? a[3] ?? a[4] ?? '')) found.push(`unsafe link on <${name}>`)
      }
    }
  }
  return found
}

export function checkContent() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const problems = []
  for (const dir of ['src/posts', 'src/learn', 'src/briefs'])
    for (const f of readdirSync(join(root, dir)).filter((f) => f.endsWith('.md'))) {
      const text = readFileSync(join(root, dir, f), 'utf8').replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, '')
      for (const p of problemsIn(text)) problems.push(`${dir}/${f}: ${p}`)
    }
  return problems
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const problems = checkContent()
  if (problems.length) {
    console.error('Blocked content:\n' + problems.join('\n'))
    process.exit(1)
  }
  console.log('content HTML ok')
}
