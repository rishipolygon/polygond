// Loads every weekly brief in src/briefs at build time.
// A brief is Markdown with front matter: title, date (YYYY-MM-DD), issue, summary.
// The filename (the date) becomes the URL: 2026-12-08.md -> /brief/2026-12-08

// The /brief archive and its nav link are switched off for now. Single briefs at
// /brief/<date> stay reachable (the Monday email links to them) but are not
// linked from the site. Set to true to bring the archive and nav link back.
export const BRIEFS_PAGE_ENABLED = false

const files = import.meta.glob('../briefs/*.md', { query: '?raw', import: 'default', eager: true })

function parse(text) {
  const meta = {}
  let body = text
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text)
  if (m) {
    body = text.slice(m[0].length)
    for (const line of m[1].split(/\r?\n/)) {
      const i = line.indexOf(':')
      if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^["'](.*)["']$/, '$1')
    }
  }
  return { meta, body }
}

export const briefs = Object.entries(files)
  .map(([path, raw]) => {
    const slug = path.split('/').pop().replace(/\.md$/, '')
    const { meta, body } = parse(raw)
    return { slug, title: meta.title || slug, date: meta.date || slug, issue: meta.issue || '', summary: meta.summary || '', body }
  })
  .sort((a, b) => b.date.localeCompare(a.date))
